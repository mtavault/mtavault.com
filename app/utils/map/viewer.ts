import { Frustum, LinearToneMapping, MathUtils, Matrix4, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Intersection } from 'three';
import { createTextureLoader } from '../model/build';
import { parseModelFile } from '../model/parser';
import { takePhoto } from '../model/photo';
import { createBreaks } from '../model/scenery/breaks';
import { createBatches, type Batch } from './batch';
import { createFlyControls } from './fly-controls';
import { createLamps } from './lamps';
import { getDarkness } from './light';
import { loadModels } from './load-models';
import { createMarkers } from './markers';
import { createPickups } from './pickups';
import { PLACE_SIZE } from './places';
import { createReflections } from './reflections';
import { createSpawnpoints, describeSpawn } from './spawnpoints';
import { createSurroundings } from './surroundings';
import type { LoadFile, MapScene, PickedObject, SceneSpawn } from './types';

const FIELD_OF_VIEW = 65;
const MAX_PIXEL_RATIO = 2;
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

/** Meters behind and above the spawnpoint */
const START_DISTANCE = 14;
const START_HEIGHT = 5;

/** Progress from 0 to 1 */
export type LoadProgress = { progress: number; missingObjects: number; hasLamps: boolean };

type Events = { onPick: (object?: PickedObject) => void; /** The mouse looks around until it is released */ onCapture: (isCaptured: boolean) => void };

export type MapViewer = ReturnType<typeof createMapViewer>;

/** Everything that needs three.js, only load it in the browser and when it is needed */
export function createMapViewer(canvas: HTMLCanvasElement, map: MapScene, { onPick, onCapture }: Events) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  // Changes nothing at first, but the brightness can be changed without new programs
  renderer.toneMapping = LinearToneMapping;
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 16 / 9, 0.3);
  const scene = new Scene();
  const origin = new Vector3(...getStart(map));
  const surroundings = createSurroundings(scene, map.look, origin);
  const markers = createMarkers(map.markers, origin);
  const lamps = createLamps(surroundings.viewDistance, window.matchMedia('(pointer: coarse)').matches);
  const isAnimated = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pickups = createPickups(map.pickups, isAnimated);
  const spawnpoints = createSpawnpoints(map.spawns);
  const batches: Batch[] = [];
  const takeBreak = createBreaks(() => false);
  let hasChanged = true;
  let lastTime = 0;
  /** When the last picture was drawn */
  let lastRender = 0;
  let isDisposed = false;

  const reflections = map.spawns.length ? createReflections(renderer, scene, new Vector3(0, REFLECTION_HEIGHT, 0)) : undefined;
  scene.add(markers.group, lamps.group, spawnpoints.group);
  camera.far = surroundings.viewDistance * 1.1;

  const requestRender = () => {
    hasChanged = true;
  };

  const describe = ({ object, instanceId = 0 }: Intersection): PickedObject | undefined => {
    const spawns: SceneSpawn[] | undefined = object.userData.spawns;
    if (spawns) return describeSpawn(spawns[instanceId]!);

    const batch = batches.find(({ meshes }) => meshes.some((mesh) => mesh === object));
    if (!batch) return;

    const { model, getIndex } = batch;
    if (pickups.has(model)) return pickups.describe(model, getIndex(instanceId));

    const isCustom = [model.dff, ...model.txds].some(({ checksum }) => checksum !== undefined);

    return { id: model.id, name: model.name, detail: `id ${model.id}${isCustom ? ' · Customized' : ''}` };
  };

  /** Finds the object at a point of the view, from 0 to 1 */
  const pick = (x: number, y: number) => {
    const raycaster = new Raycaster();
    raycaster.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), camera);

    const meshes = batches.flatMap((batch) => batch.meshes.filter(({ visible }) => visible));
    const [hit] = raycaster.intersectObjects([...meshes, ...spawnpoints.group.children], false);
    onPick(hit && describe(hit));
  };

  const controls = createFlyControls(camera, canvas, { onChange: requestRender, onClick: pick, onCapture });

  const resetView = () => {
    const angle = MathUtils.degToRad(map.spawns[0]?.rotation[2] ?? 0);
    const forward = new Vector3(-Math.sin(angle), 0, -Math.cos(angle));
    const position = forward.clone().multiplyScalar(-START_DISTANCE).setY(START_HEIGHT);

    controls.setView(position, forward.multiplyScalar(START_DISTANCE));
  };
  resetView();

  const isMoving = (time: number) => pickups.isTurning() || (isAnimated && time - lastRender >= WATER_INTERVAL && surroundings.sea.isInSight(camera.position));

  const render = (time: number) => {
    lastRender = time;
    camera.updateMatrixWorld();
    const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));

    pickups.turn(time);
    for (const batch of batches) batch.update(frustum, camera.position, surroundings.viewDistance);
    markers.update(camera.position, surroundings.viewDistance);
    lamps.update(frustum, camera.position);
    surroundings.sea.update(camera.position, isAnimated ? time : 0);
    renderer.render(scene, camera);
  };

  const updateReflections = async () => {
    await reflections?.update(
      (frustum, place) => {
        spawnpoints.group.visible = false;
        for (const batch of batches) batch.update(frustum, place, surroundings.viewDistance);
      },
      () => !isDisposed,
    );
    spawnpoints.group.visible = true;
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
    isNight: getDarkness(map.look.hour) > 0,

    /** Objects appear one after another, the view can be used in the meantime */
    async load(loadFile: LoadFile, onProgress: (progress: LoadProgress) => void) {
      const models = [...map.models, ...pickups.models];
      let done = 0;
      let missingObjects = 0;

      const isWanted = () => !isDisposed;
      const others = [loadEffects(loadFile), spawnpoints.load({ loadFile, origin, lamps, isWanted, onLoad: requestRender })];

      await loadModels(models, {
        loadFile,
        origin,
        isWanted,
        onModel: async (model, loaded) => {
          await takeBreak();
          if (isDisposed) return;

          if (loaded) {
            const added = createBatches(loaded.dff, model, { getTexture: loaded.getTexture, look: map.look, origin, lamps });
            batches.push(...added);
            if (pickups.has(model)) pickups.add(added);
            for (const { meshes } of added) scene.add(...meshes);
          } else {
            missingObjects += model.places.length / PLACE_SIZE;
          }

          requestRender();
          onProgress({ progress: ++done / models.length, missingObjects, hasLamps: !lamps.isEmpty });
        },
      });
      await Promise.all(others);
      if (!isDisposed) await updateReflections();
    },

    setLamps(isOn: boolean) {
      lamps.toggle(isOn);
      requestRender();
    },

    setBright(isBright: boolean) {
      renderer.toneMappingExposure = isBright ? BRIGHT_EXPOSURE : 1;
      requestRender();
    },

    /** Image of the current view */
    capture() {
      // Chooses the visible objects
      render(lastTime);

      return takePhoto(renderer, scene, camera, 'map');
    },

    resize(width: number, height: number) {
      if (!width || !height) return;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      requestRender();
    },

    /** Only draws while something moves, a still view costs nothing */
    setRunning(isRunning: boolean) {
      renderer.setAnimationLoop(
        isRunning
          ? (time) => {
              controls.update(Math.min((time - lastTime) / 1000, MAX_FRAME_TIME));
              lastTime = time;
              if (!hasChanged && !isMoving(time)) return;

              hasChanged = false;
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

/** Shared by many materials, disposing one twice does nothing */
function disposeTextures(batches: Batch[]) {
  for (const { meshes } of batches) {
    for (const material of meshes.flatMap((mesh) => mesh.material)) {
      if (material instanceof MeshBasicMaterial || material instanceof MeshLambertMaterial) material.map?.dispose();
    }
  }
}
