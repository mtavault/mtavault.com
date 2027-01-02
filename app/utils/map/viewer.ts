import {
  CanvasTexture,
  Frustum,
  Group,
  LinearFilter,
  LinearToneMapping,
  MathUtils,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Intersection,
  type Object3D,
} from 'three';
import { createTextureLoader, getTextures } from '../model/build';
import { parseModelFile } from '../model/parser';
import { takePhoto } from '../model/photo';
import { createResolution } from '../model/resolution';
import { createBreaks } from '../model/scenery/breaks';
import { compilePrograms } from '../model/scenery/programs';
import { createBatches, type Batch } from './batch';
import type { ColorStyleName } from './color-styles';
import { createFlyControls, type FlyControls } from './fly-controls';
import { createGlow } from './glow';
import { createLamps } from './lamps';
import { createHighlight, type Selection } from './highlight';
import { createLens } from './lens';
import { getDarkness } from './light';
import { loadModels } from './load-models';
import { createMarkers } from './markers';
import { createPickups } from './pickups';
import { PLACE_SIZE, toMatrix, toView } from './places';
import { describeObject } from './properties';
import { createReflections } from './reflections';
import { createScreen } from './screen';
import { createScriptMarkers, describeExit, describeScriptMarker } from './script-markers';
import { createSpawnpoints, describeSpawn } from './spawnpoints';
import { createSurroundings } from './surroundings';
import { VEHICLE_ALPHA } from './vehicle-light';
import type { LoadFile, MapScene, PickedObject, Position, SceneLook, SceneSpawn, ScriptMarker } from './types';

/** The game shows 70 degrees from left to right, this is the same from top to bottom */
const FIELD_OF_VIEW = 43;
/** Shows what is hidden in the dark */
const BRIGHT_EXPOSURE = 3;
/** Seconds, so that nothing jumps after the page was in the background */
const MAX_FRAME_TIME = 0.1;

/** Milliseconds between two pictures if only the water moves, which saves a lot of power */
const WATER_INTERVAL = 1000 / 30;

/** Textures of the game that don't belong to an object */
const EFFECTS_FILE = { path: 'particle.txd' };
const WATER_TEXTURE = 'waterclear256';
const GLOW_TEXTURE = 'coronastar';
/** The number of the game for repeating */
const REPEAT = 1;

/** Meters above the first spawnpoint, where the reflections of the vehicles are taken */
const REFLECTION_HEIGHT = 1;

/** Meters, a vehicle that is higher starts in the air and has no shadow */
const MAX_GROUND_DISTANCE = 3;

/** Like the camera of the game, which follows further behind a longer vehicle. In meters. */
const FOLLOW_DISTANCE = 4.5;
/** Above the roof */
const FOLLOW_HEIGHT = 0.5;
/** How far the camera looks down */
const FOLLOW_ANGLE = MathUtils.degToRad(8);
/** A steeper vehicle would turn the whole view */
const MAX_SLOPE = MathUtils.degToRad(35);

/** Objects at the edge of the view are further away than the fog reaches, which only counts straight ahead */
const EDGE_DISTANCE = 1.65;
/** Meters, above this nobody would notice that one appears */
const MAX_EDGE_DISTANCE = 1000;

/** Meters, nobody can tell what was clicked any further away */
const MAX_PICK_DISTANCE = 200;

/** Progress from 0 to 1 */
export type LoadProgress = { progress: number; missingObjects: number; hasLamps: boolean };

type Events = { onPick: (object?: PickedObject) => void; /** The mouse looks around until it is released */ onCapture: (isCaptured: boolean) => void };

export type MapViewer = ReturnType<typeof createMapViewer>;

/** Everything that needs three.js, only load it in the browser and when it is needed */
export function createMapViewer(canvas: HTMLCanvasElement, map: MapScene, { onPick, onCapture }: Events) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true });
  // Changes nothing at first, but the brightness can be changed without new programs
  renderer.toneMapping = LinearToneMapping;
  const resolution = createResolution(renderer);
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 16 / 9, 0.3);
  const scene = new Scene();
  const origin = new Vector3(...getStart(map));
  const scripted = map.scriptMarkers ?? [];
  const surroundings = createSurroundings(scene, [map.look, ...scripted.flatMap(({ look }) => look ?? [])], origin);
  const markers = createMarkers(map.markers, origin);
  const scriptMarkers = createScriptMarkers(scripted, origin);
  const lamps = createLamps(surroundings.maxViewDistance, window.matchMedia('(pointer: coarse)').matches);
  const isAnimated = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pickups = createPickups(map.pickups, isAnimated);
  const spawnpoints = createSpawnpoints(map.spawns, surroundings.maxViewDistance);
  const highlight = createHighlight();
  const screen = createScreen(renderer);
  const glow = createGlow(renderer, screen);
  const lens = createLens(renderer, screen);
  const batches: Batch[] = [];
  const takeBreak = createBreaks(() => false);
  let hasChanged = true;
  let lastTime = 0;
  /** When the last picture was drawn */
  let lastRender = 0;
  /** When something in the view was different for the last time */
  let lastChange = 0;
  let areScriptMarkersShown = true;
  let isGlowing = true;
  const vehicleAlpha = { value: 1 };
  let isBrighter = false;
  let darkness = getDarkness(map.look.hour);
  /** Where the visitor was before following a teleport */
  const viewsBefore = new Map<ScriptMarker, ReturnType<FlyControls['getView']>>();
  let isDisposed = false;

  const reflections = map.spawns.length ? createReflections(renderer, scene, new Vector3(0, REFLECTION_HEIGHT, 0)) : undefined;
  scene.add(markers.group, scriptMarkers.group, lamps.group, spawnpoints.group, highlight.group);
  camera.far = surroundings.maxViewDistance * 1.1;

  /** Does the slow part of drawing something for the first time. The view would stop when it comes into sight otherwise. */
  const prepare = async (object: Object3D) => {
    await compilePrograms(renderer, object, { camera, scene, target: null, toneMapping: renderer.toneMapping });

    for (const texture of getTextures(object)) {
      await takeBreak();
      if (isDisposed) return;

      renderer.initTexture(texture);
    }
  };

  const getObjectDistance = () => {
    const distance = surroundings.getViewDistance();

    return Math.max(distance, Math.min(distance * EDGE_DISTANCE, MAX_EDGE_DISTANCE));
  };

  const requestRender = () => {
    hasChanged = true;
  };

  const describe = (hit: Intersection): PickedObject | undefined => {
    const { object, instanceId = 0 } = hit;
    const scriptMarker = scriptMarkers.describe(hit);
    if (scriptMarker) return scriptMarker;

    const spawns: SceneSpawn[] | undefined = object.userData.spawns;
    if (spawns) return describeSpawn(spawns[instanceId]!);

    const batch = batches.find(({ meshes }) => meshes.some((mesh) => mesh === object));
    if (!batch) return;

    const { model, getIndex } = batch;
    if (pickups.has(model)) return pickups.describe(model, getIndex(instanceId));

    const isCustom = [model.dff, ...model.txds].some(({ checksum }) => checksum !== undefined);

    return { id: model.id, name: model.name, detail: `id ${model.id}${isCustom ? ' · Customized' : ''}`, ...describeObject(model, getIndex(instanceId), map.models) };
  };

  /** Script markers show it on their own */
  const getSelection = ({ object, instanceId = 0 }: Intersection): Selection | undefined => {
    const spawns: SceneSpawn[] | undefined = object.userData.spawns;
    if (spawns) return spawnpoints.getSelection(spawns, instanceId);

    const batch = batches.find(({ meshes }) => meshes.some((mesh) => mesh === object));
    if (!batch) return;

    const place = batch.getPlace(instanceId);

    return { meshes: batch.meshes, getPlace: () => place };
  };

  const showSelection = (picked?: PickedObject, selection?: Selection) => {
    highlight.select(selection);
    scriptMarkers.select(picked);
    requestRender();
  };

  const select = (picked?: PickedObject, selection?: Selection) => {
    showSelection(picked, selection);
    onPick(picked);
  };

  /** Finds the object at a point of the view, from 0 to 1 */
  const pick = (x: number, y: number) => {
    const raycaster = new Raycaster();
    raycaster.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), camera);
    raycaster.far = MAX_PICK_DISTANCE;

    const meshes = batches.flatMap((batch) => batch.meshes.filter(({ visible }) => visible));
    const hit = raycaster.intersectObjects([...meshes, ...spawnpoints.getMeshes(), ...scriptMarkers.getTargets()], false)[0];
    select(hit && describe(hit), hit && getSelection(hit));
  };

  const controls = createFlyControls(camera, canvas, { onChange: requestRender, onClick: pick, onCapture });

  /** From behind a vehicle at this place, which is the one of the first spawnpoint */
  const showPlace = (place: Vector3, forward: Vector3) => {
    const { length, height } = spawnpoints.getSize(map.spawns[0]?.vehicle);
    const target = place.clone();
    target.y += height + FOLLOW_HEIGHT;

    const heading = Math.atan2(forward.x, forward.z);
    const slope = MathUtils.clamp(Math.asin(MathUtils.clamp(forward.y, -1, 1)), -MAX_SLOPE, MAX_SLOPE);
    const direction = new Vector3().setFromSphericalCoords(1, Math.PI / 2 - slope + FOLLOW_ANGLE, heading);

    controls.setView(target.clone().addScaledVector(direction, -length - FOLLOW_DISTANCE), target);
  };

  const setLook = (look: SceneLook) => {
    surroundings.setLook(look);
    darkness = getDarkness(look.hour);
    requestRender();
  };

  /** Until the visitor moves */
  let startView: ReturnType<FlyControls['getView']> | undefined;

  const showStart = () => {
    showPlace(new Vector3(), getForward(map.spawns[0]?.rotation));
    startView = controls.getView();
  };

  const resetView = () => {
    setLook(map.look);
    showStart();
  };
  resetView();

  /** Only now, the size of the vehicle is known */
  const onVehicle = () => {
    const { position, target } = controls.getView();
    if (startView?.position.equals(position) && startView.target.equals(target)) showStart();

    requestRender();
  };

  const isMoving = (time: number) => pickups.isTurning() || lens.isFocusing(time - lastChange) || (isAnimated && time - lastRender >= WATER_INTERVAL && surroundings.sea.isInSight(camera.position));

  /** Chooses what can be seen from a place, everything would be visible at full strength otherwise */
  const showFrom = (frustum: Frustum, place: Vector3) => {
    for (const batch of batches) batch.update(frustum, place, getObjectDistance());
    markers.update(place, getObjectDistance());
    lamps.update(frustum, place, spawnpoints.group.visible);
  };

  /** Everything would glow while it is brighter than it should be */
  const hasGlow = () => isGlowing && !isBrighter;
  const hasFinish = () => hasGlow() || glow.hasColors() || lens.isUsed;

  /** Everything that can be in front of something else, also the sea */
  const getSolidMeshes = () => {
    const vehicles = spawnpoints.group.visible ? spawnpoints.getMeshes() : [];

    return [surroundings.sea.mesh, ...vehicles, ...batches.flatMap(({ meshes }) => meshes.filter(({ visible }) => visible))];
  };

  const render = (time: number) => {
    lastRender = time;
    camera.updateMatrixWorld();
    const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));

    pickups.turn(time);
    showFrom(frustum, camera.position);
    scriptMarkers.update(camera, getObjectDistance());
    highlight.update(camera.position, getObjectDistance(), canvas);
    surroundings.sea.update(camera.position, isAnimated ? time : 0);
    vehicleAlpha.value = hasGlow() ? VEHICLE_ALPHA : 1;
    renderer.render(scene, camera);
    if (hasFinish()) glow.render(darkness, hasGlow(), (picture) => lens.apply(picture, { meshes: getSolidMeshes(), camera, time }));
  };

  /** Only looks for the ground below the first vehicle, which takes a while in a large map */
  const addVehicleShadows = () => {
    const [spawn] = map.spawns;
    if (!spawn) return;

    const down = new Vector3(0, 0, -1).transformDirection(toMatrix([0, 0, 0, ...spawn.rotation, 1, 1], 0, new Vector3()));
    const raycaster = new Raycaster(new Vector3(), down, 0, MAX_GROUND_DISTANCE);
    const hit = raycaster.intersectObjects(
      batches.flatMap(({ meshes }) => meshes),
      false,
    )[0];
    if (hit) spawnpoints.showShadows(hit.distance, origin);
  };

  /** The parts of a photo are drawn on their own, light has to reach from one to the next */
  const finishPhoto = (photo: HTMLCanvasElement) => {
    const texture = new CanvasTexture(photo);
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    glow.renderPicture(texture, darkness, hasGlow(), (picture) => lens.apply(picture, { meshes: getSolidMeshes(), camera }));
    texture.dispose();
  };

  const updateReflections = async () => {
    const hiddenGroups = [spawnpoints.group, scriptMarkers.group, highlight.group];

    await reflections?.update(
      (frustum, place) => {
        for (const hidden of hiddenGroups) hidden.visible = false;
        showFrom(frustum, place);
      },
      () => !isDisposed,
    );
    if (isDisposed) return;

    // The objects around the start were just chosen for the reflections
    addVehicleShadows();
    spawnpoints.group.visible = highlight.group.visible = true;
    scriptMarkers.group.visible = areScriptMarkersShown;
    requestRender();
  };

  const loadEffects = async (loadFile: LoadFile) => {
    try {
      const getTexture = createTextureLoader(await parseModelFile('txd', await loadFile(EFFECTS_FILE)));
      if (isDisposed) return;

      const [water, glow] = [WATER_TEXTURE, GLOW_TEXTURE].map((name) => getTexture({ name, wrapU: REPEAT, wrapV: REPEAT })?.map);
      if (water) surroundings.sea.setTexture(water);
      if (glow) markers.setGlow(glow);
      requestRender();
    } catch (err) {
      // Both also look fine without them
      console.warn('Could not load the textures of the water and the markers', err);
    }
  };

  return {
    controls,
    resetView,
    setLook,
    isNight: getDarkness(map.look.hour) > 0,
    hasScriptMarkers: !scriptMarkers.isEmpty,

    clearSelection: () => showSelection(),

    setScriptMarkers(areShown: boolean) {
      areScriptMarkersShown = scriptMarkers.group.visible = areShown;
      requestRender();
    },

    setFog(isOn: boolean) {
      surroundings.setFog(isOn);
      requestRender();
    },

    /** Goes to where the car ends up */
    follow(marker: ScriptMarker) {
      if (!marker.teleport) return;

      const { position, rotation, velocity } = marker.teleport;
      viewsBefore.set(marker, controls.getView());
      select(describeExit(marker));
      const direction = velocity && new Vector3(velocity[0], 0, -velocity[1]);
      const isMoving = direction && direction.length() > 0;

      showPlace(toView(position, origin), isMoving ? direction.normalize() : getForward(rotation));
    },

    /** Back to where the visitor was before, or to the start of the teleport */
    goBack(marker: ScriptMarker) {
      const view = viewsBefore.get(marker);
      select(describeScriptMarker(marker));

      if (view) controls.setView(view.position, view.target);
      else showPlace(toView(marker.position, origin), getHeading(camera));
    },

    /** Objects appear one after another, the view can be used in the meantime */
    async load(loadFile: LoadFile, onProgress: (progress: LoadProgress) => void) {
      const models = [...map.models, ...pickups.models];
      let done = 0;
      let missingObjects = 0;

      const isWanted = () => !isDisposed;
      const others = [loadEffects(loadFile), spawnpoints.load({ loadFile, origin, lamps, maxAlpha: vehicleAlpha, prepare, isWanted, onLoad: onVehicle })];

      await loadModels(models, {
        loadFile,
        origin,
        isWanted,
        onModel: async (model, loaded) => {
          await takeBreak();
          if (isDisposed) return;

          if (loaded) {
            const added = createBatches(loaded.dff, model, { getTexture: loaded.getTexture, look: map.look, origin, lamps });
            const meshes = added.flatMap((batch) => batch.meshes);
            // Some models only have parts that are never shown
            if (meshes.length) await prepare(new Group().add(...meshes));
            if (isDisposed) return added.forEach((batch) => batch.dispose());

            batches.push(...added);
            if (pickups.has(model)) pickups.add(added);
            if (meshes.length) scene.add(...meshes);
          } else {
            missingObjects += model.places.length / PLACE_SIZE;
          }

          requestRender();
          onProgress({ progress: ++done / models.length, missingObjects, hasLamps: !lamps.isEmpty });
        },
      });
      await Promise.all(others);
      // The vehicles have lamps too, even if no object has some
      if (!isDisposed) onProgress({ progress: 1, missingObjects, hasLamps: !lamps.isEmpty || spawnpoints.hasLamps() });
      // The water and the markers have got their textures
      if (!isDisposed) await prepare(scene);
      if (!isDisposed) await updateReflections();
    },

    setLamps(isOn: boolean) {
      lamps.toggle(isOn);
      spawnpoints.setLamps(isOn);
      requestRender();
    },

    /** False while the vehicles are loading, or if all of them have a livery */
    hasPaint: () => spawnpoints.hasPaint(),

    setPaint(color: string) {
      spawnpoints.setPaint(color);
      requestRender();
    },

    /** 0 turns it off, 1 is the usual strength */
    setGlow(strength: number) {
      isGlowing = strength > 0;
      glow.setStrength(strength);
      requestRender();
    },

    setColorStyle(name: ColorStyleName) {
      glow.setStyle(name);
      requestRender();
    },

    setVignette(isOn: boolean) {
      glow.setVignette(isOn);
      requestRender();
    },

    /** Like after rain */
    setReflectiveRoads(isOn: boolean) {
      lens.setReflectiveRoads(isOn);
      requestRender();
    },

    /** Only what is in the middle of the view is sharp */
    setDepthOfField(isOn: boolean) {
      lens.setDepthOfField(isOn);
      requestRender();
    },

    setBright(isBright: boolean) {
      isBrighter = isBright;
      const exposure = isBright ? BRIGHT_EXPOSURE : 1;
      renderer.toneMappingExposure = exposure;
      surroundings.setExposure(exposure);
      requestRender();
    },

    /** For thumbnails, which would all show the same car in front of the map. Goes to where it stands, the road would be empty otherwise. */
    showWithoutVehicles() {
      spawnpoints.group.visible = false;
      requestRender();

      const [spawn] = map.spawns;
      if (!spawn) return;

      const step = getForward(spawn.rotation).multiplyScalar(spawnpoints.getSize(spawn.vehicle).length + FOLLOW_DISTANCE);
      const { position, target } = controls.getView();
      controls.setView(position.add(step), target.add(step));
    },

    /** Image of the current view */
    capture() {
      // Nobody sees them in the game. The picture itself is drawn right away, only saving it takes longer.
      scriptMarkers.group.visible = highlight.group.visible = false;
      // Chooses the visible objects
      render(lastTime);
      vehicleAlpha.value = hasGlow() ? VEHICLE_ALPHA : 1;
      const photo = takePhoto(renderer, scene, camera, 'map', hasFinish() ? finishPhoto : undefined);

      scriptMarkers.group.visible = areScriptMarkersShown;
      highlight.group.visible = true;
      requestRender();

      return photo;
    },

    resize(width: number, height: number) {
      if (!width || !height) return;

      resolution.resize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      requestRender();
    },

    /** Only draws while something moves, a still view costs nothing */
    setRunning(isRunning: boolean) {
      renderer.setAnimationLoop(
        isRunning
          ? (time) => {
              const duration = time - lastTime;
              controls.update(Math.min(duration / 1000, MAX_FRAME_TIME));
              lastTime = time;
              if (!hasChanged && !isMoving(time)) return;

              if (hasChanged) lastChange = time;
              hasChanged = false;
              resolution.check(duration);
              render(time);
            }
          : null,
      );
    },

    dispose() {
      isDisposed = true;
      renderer.setAnimationLoop(null);
      controls.dispose();
      surroundings.dispose();
      markers.dispose();
      scriptMarkers.dispose();
      highlight.dispose();
      glow.dispose();
      lens.dispose();
      screen.dispose();
      spawnpoints.dispose();
      reflections?.dispose();
      lamps.dispose();
      disposeTextures(batches);
      batches.forEach((batch) => batch.dispose());
      renderer.dispose();
      // Browsers only allow a few of them at the same time
      renderer.forceContextLoss();
    },
  };
}

/** The spawnpoint, or any object if there is none */
const getStart = ({ spawns, models }: MapScene): [number, number, number] => spawns[0]?.position ?? ((models[0]?.places.slice(0, 3) ?? [0, 0, 0]) as [number, number, number]);

/** Where a vehicle looks, also up or down a slope */
const getForward = (rotation: Position = [0, 0, 0]) => new Vector3(0, 1, 0).transformDirection(toMatrix([0, 0, 0, ...rotation, 1, 1], 0, new Vector3()));

/** Where the camera looks, only to the sides */
function getHeading(camera: PerspectiveCamera) {
  const heading = camera.getWorldDirection(new Vector3()).setY(0);

  return heading.length() > 0 ? heading.normalize() : getForward();
}

/** Shared by many materials, disposing one twice does nothing */
function disposeTextures(batches: Batch[]) {
  for (const { meshes } of batches) {
    for (const material of meshes.flatMap((mesh) => mesh.material)) {
      if (material instanceof MeshBasicMaterial || material instanceof MeshLambertMaterial) material.map?.dispose();
    }
  }
}
