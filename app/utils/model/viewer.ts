import {
  Box3,
  CanvasTexture,
  LinearFilter,
  MathUtils,
  Mesh,
  NeutralToneMapping,
  NoToneMapping,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ColorStyleName } from '../map/color-styles';
import type { Subject } from '../map/depth-of-field';
import { createGlow } from '../map/glow';
import { createLens } from '../map/lens';
import { createScreen } from '../map/screen';
import { buildModel, createWheelRoller, disposeModel, getMaterials, getTextures, isVehicleModel } from './build';
import type { DffModel } from './dff';
import { createLamps } from './lamps';
import { createLightEffects } from './light-effects';
import { DEFAULT_PAINT, isPaint, setPaint } from './paint';
import { takePhoto } from './photo';
import { createResolution } from './resolution';
import { pause } from './scenery/breaks';
import { compilePrograms } from './scenery/programs';
import type { SceneryName } from './scenery';
import type { ReadyScenery } from './scenery/stage';
import { SCENERY_RADIUS } from './scenery/shaders';
import { getSteeringWheel } from './steering-wheel';
import { createStudio } from './studio';
import { createCut, createSweep, ease, SWEEP_DURATION } from './sweep';
import type { TextureImage } from './txd';

const FIELD_OF_VIEW = 35;
const MARGIN = 1.2;
const ZOOM_STEP = 1.3;
/** The camera stays this far above the ground for vehicles, compared to their size */
const GROUND_DISTANCE = 0.03;

/** Meters per second, slow enough to still see the rims */
const DRIVING_SPEED = 2.5;
/** Seconds until a vehicle has reached this speed or stands still again */
const ACCELERATION_DURATION = 1.8;
/** Seconds, so that nothing jumps after the page was in the background */
const MAX_FRAME_TIME = 0.1;

/** From the front, slightly to the side and from above */
const VIEW_DIRECTION = new Vector3(-1, 0.1, -1).normalize();

/** As large as a normal car, so the scene hardly changes once the model is there */
const EMPTY_BOX = new Box3(new Vector3(-1, 0, -2.3), new Vector3(1, 1.3, 2.3));

/** The light on the floor gets brighter and darker while something is loading */
const PULSE_DURATION = 1.8;
const PULSE_BRIGHTNESS = 0.8;

/** Seconds until it is dark after the lights of a model were turned on */
const NIGHTFALL = 0.7;
/** Seconds until a scenery has replaced the room, as long as a model needs to appear */
const SCENE_CHANGE = SWEEP_DURATION;

type PreparedModel = { object: Object3D; isVehicle: boolean; cut: ReturnType<typeof createCut> };
type ShowOptions = {
  /** Another skin or variant of the same model keeps the view and the position of the wheels */
  isSameModel?: boolean;
  isAnimated?: boolean;
};

/** The lamps of a vehicle or the light sources that are stored in a model, it can have both */
type Lamps = NonNullable<ReturnType<typeof createLamps> | ReturnType<typeof createLightEffects>>;

export type ModelViewer = ReturnType<typeof createModelViewer>;

/** Everything that needs three.js, only load it in the browser and when it is needed */
export function createModelViewer(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const resolution = createResolution(renderer);
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 16 / 9);
  const scene = new Scene();
  const studio = createStudio(renderer, scene);
  const screen = createScreen(renderer);
  /** Only changes the colors, the lamps of models already have their own glow */
  const colors = createGlow(renderer, screen);
  const lens = createLens(renderer, screen);
  renderer.shadowMap.enabled = true;
  // Neither the model nor the light moves, drawing the shadow once is enough
  renderer.shadowMap.autoUpdate = false;

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.autoRotateSpeed = 1;

  let model: PreparedModel | undefined;
  let sweep: ReturnType<typeof createSweep> | undefined;
  /** The model before this one, only until it is completely replaced */
  let leaving: { model: PreparedModel; rollWheels: ReturnType<typeof createWheelRoller> } | undefined;
  let glide: ReturnType<typeof createGlide> | undefined;
  let isLoading = false;
  let isLit = false;
  let darkness = 0;
  /** Only vehicles are shown in a scenery */
  let isOutside = true;
  let sceneryName: SceneryName | undefined;
  /** Waits until the previous scenery is gone */
  let nextScenery: ReadyScenery | undefined;
  let sceneryAmount = 0;
  let sceneryRequest = 0;
  let pulseTime = 0;
  let hasChanged = true;
  let rollWheels: ReturnType<typeof createWheelRoller>;
  let lamps: Lamps[] = [];
  let isDriving = false;
  let paint = DEFAULT_PAINT;
  /** From 0 (stands still) to 1 (full speed) */
  let pace = 0;
  let distance = 0;
  let lastTime = 0;
  let ground = 0;
  /** Around the model, measuring it takes too long for every picture */
  let bounds = EMPTY_BOX;

  const requestRender = () => {
    hasChanged = true;
  };

  const getModelMaterials = () => {
    const materials: Material[] = [];
    model?.object.traverse((object) => {
      if (object instanceof Mesh) materials.push(...getMaterials(object));
    });

    return materials;
  };
  controls.addEventListener('change', requestRender);

  const stopGlide = () => {
    glide = undefined;
  };
  controls.addEventListener('start', stopGlide);

  const getBox = () => (model ? new Box3().setFromObject(model.object) : EMPTY_BOX);

  const setRange = (box: Box3) => {
    const size = Math.max(box.getSize(new Vector3()).length(), 0.01);

    camera.near = size / 100;
    // The scenery has the same size for small models
    camera.far = Math.max(size * 50, SCENERY_RADIUS * 1.5);
    camera.updateProjectionMatrix();

    controls.minDistance = size / 10;
    controls.maxDistance = size * 8;
    ground = box.min.y + size * GROUND_DISTANCE;
  };

  /** The camera would get below the ground otherwise. Everything else can be seen from all sides. */
  const updateControls = () => {
    if (model && !model.isVehicle) {
      controls.maxPolarAngle = Math.PI;
      controls.update();
      return;
    }

    const { target } = controls;
    // Can be moved too
    target.y = Math.max(target.y, ground);

    const height = (ground - target.y) / camera.position.distanceTo(target);
    controls.maxPolarAngle = Math.acos(MathUtils.clamp(height, -1, 0));
    controls.update();
  };

  const resetView = () => {
    const box = getBox();
    const center = box.getCenter(new Vector3());

    stopGlide();
    setRange(box);
    camera.position.copy(center).addScaledVector(VIEW_DIRECTION, getFitDistance(box, camera));
    controls.target.copy(center);
    controls.update();
    requestRender();
  };

  /** Moves the floor to another model without a visible change, then the camera slowly gets to the right place */
  const glideTo = (box: Box3) => {
    const { position, scale } = studio.floor;
    const previous = { position: position.clone(), scale: scale.x };
    studio.place(box);

    for (const point of [camera.position, controls.target]) {
      point
        .sub(previous.position)
        .multiplyScalar(scale.x / previous.scale)
        .add(position);
    }

    setRange(box);
    glide = createGlide(camera, controls, box);
  };

  const getMeshes = (object: Object3D) => {
    const meshes: Mesh[] = [];
    object.traverseVisible((child) => {
      if (child instanceof Mesh) meshes.push(child);
    });

    return meshes;
  };

  /** All of the model stays sharp */
  const getSubject = (): Subject => {
    const direction = camera.getWorldDirection(new Vector3());
    const size = bounds.getSize(new Vector3());
    const middle = bounds.getCenter(new Vector3()).sub(camera.position).dot(direction);
    // Half of the box along the view
    const reach = (Math.abs(direction.x) * size.x + Math.abs(direction.y) * size.y + Math.abs(direction.z) * size.z) / 2;

    return { nearest: Math.max(middle - reach, camera.near), farthest: Math.max(middle + reach, camera.near), size: size.length() };
  };

  const addDepth = (picture: Texture) => {
    if (!lens.isUsed) return picture;

    const models = [model?.object, leaving?.model.object].filter((object) => !!object);
    return lens.apply(picture, { meshes: [...studio.getSolidMeshes(), ...models.flatMap(getMeshes)], camera, subject: getSubject() });
  };

  const hasShaders = () => colors.hasColors() || lens.isUsed;

  const render = () => {
    renderer.render(scene, camera);
    if (hasShaders()) colors.render(darkness, false, addDepth);
  };

  /** The parts of a photo are drawn on their own, but the blur needs all of it */
  const finishPhoto = (photo: HTMLCanvasElement) => {
    const texture = new CanvasTexture(photo);
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    colors.renderPicture(texture, darkness, false, addDepth);
    texture.dispose();
  };

  const remove = ({ object }: PreparedModel) => {
    lens.forget(getMeshes(object));
    scene.remove(object);
    disposeModel(object);
  };

  /** Nothing else should slow this down */
  const isAppearing = () => !!sweep || !!glide;

  const toggleLamps = () => {
    for (const { toggle } of lamps) toggle(isLit);
  };

  const finishSweep = () => {
    if (!sweep) return;

    if (leaving) remove(leaving.model);
    leaving = undefined;
    sweep = undefined;
    model?.cut.remove();
    studio.setShadow(1);
    toggleLamps();
    requestRender();
  };

  const dim = (seconds: number) => {
    const target = isLit ? 1 : 0;
    // A model appears before its lights are turned on
    if (darkness === target || !model || sweep) return;

    darkness = approach(darkness, target, seconds / NIGHTFALL);
    studio.setLight(model.isVehicle, ease(darkness));
    requestRender();
  };

  const changeScene = (seconds: number) => {
    if (nextScenery && !sceneryAmount) {
      lens.forget(studio.getSceneryMeshes());
      studio.useScenery(nextScenery);
      sceneryName = nextScenery.name;
      nextScenery = undefined;
    }

    const target = model?.isVehicle && isOutside && sceneryName && !nextScenery ? 1 : 0;
    if (sceneryAmount === target) return;

    sceneryAmount = approach(sceneryAmount, target, seconds / SCENE_CHANGE);
    studio.setSceneryAmount(ease(sceneryAmount));
    requestRender();
  };

  const finishScene = () => {
    // The previous scenery has to disappear before the next one is shown
    if (nextScenery) changeScene(SCENE_CHANGE);
    changeScene(SCENE_CHANGE);
  };

  const animate = (seconds: number) => {
    if (glide && glide.advance(seconds) === 1) stopGlide();
    if (!sweep) return;

    const progress = sweep.advance(seconds);
    if (!leaving) studio.setShadow(progress);
    if (progress === 1) finishSweep();
    requestRender();
  };

  const pulse = (seconds: number) => {
    // Always finishes the last one, so the light doesn't jump
    if (!isLoading && !pulseTime) return;

    pulseTime += seconds;
    if (pulseTime >= PULSE_DURATION) pulseTime = isLoading ? pulseTime % PULSE_DURATION : 0;

    studio.setFloorLight(1 + (PULSE_BRIGHTNESS * (1 - Math.cos((pulseTime / PULSE_DURATION) * Math.PI * 2))) / 2);
    requestRender();
  };

  const drive = (seconds: number) => {
    if (!rollWheels) return;

    pace = approach(pace, isDriving ? 1 : 0, seconds / ACCELERATION_DURATION);
    if (!pace) return;

    distance += seconds * DRIVING_SPEED * ease(pace);
    rollWheels(distance);
    leaving?.rollWheels?.(distance);
    studio.drive(distance);
    requestRender();
  };

  const clearLamps = () => {
    for (const { group, dispose } of lamps) {
      scene.remove(group);
      dispose();
    }

    lamps = [];
  };

  const clear = () => {
    finishSweep();
    clearLamps();
    if (model) remove(model);
    model = undefined;
  };

  /** Keeps the current model until the next one has taken its place */
  const startSweep = (next: PreparedModel) => {
    finishSweep();
    clearLamps();
    sweep = createSweep(next, model);
    if (!model) return;

    // There is only one shadow, it already belongs to the next model
    model.object.traverse((object) => {
      object.castShadow = false;
    });
    leaving = { model, rollWheels };
  };

  /** Only the room */
  const empty = () => {
    clear();
    rollWheels = undefined;
    isLit = false;
    darkness = 0;
    studio.setLight(true);
    studio.setShadow(0);
    finishScene();
    studio.place(EMPTY_BOX);
    bounds = EMPTY_BOX;
    renderer.toneMapping = getToneMapping(true);
    renderer.shadowMap.needsUpdate = true;
    resetView();
  };
  empty();

  /** The graphics card creates its programs in the background, for the view and for the reflection */
  const compile = async (object: Object3D, isVehicle: boolean, targets = [null, studio.reflection]) => {
    // One after another, only the last program of a material is waited for
    for (const target of targets) {
      await compilePrograms(renderer, object, { camera, scene, target, toneMapping: getToneMapping(isVehicle) });
    }
  };

  return {
    controls,
    resetView,
    empty,

    setLoading(value: boolean) {
      isLoading = value;
    },

    /** Does the slow part of showing a model in small steps, so the current one keeps moving */
    async prepare(dff: DffModel, images: Map<string, TextureImage>): Promise<PreparedModel> {
      if (isVehicleModel(dff)) {
        // Drawn once for all vehicles
        getSteeringWheel();
        await pause();
      }

      const object = buildModel(dff, images);
      if (new Box3().setFromObject(object).isEmpty()) throw new Error('There is nothing to see in this model');

      const prepared = { object, isVehicle: isVehicleModel(dff), cut: createCut(object) };

      for (const texture of getTextures(prepared.object)) {
        await pause();
        renderer.initTexture(texture);
      }

      await pause();
      await compile(prepared.object, prepared.isVehicle);

      return prepared;
    },

    show(next: PreparedModel, { isSameModel = false, isAnimated = false }: ShowOptions = {}) {
      const isFirst = !model;
      if (isAnimated && (isFirst || isSameModel)) startSweep(next);
      else clear();

      const { object, isVehicle } = next;
      const box = new Box3().setFromObject(object);
      model = next;
      bounds = box;

      scene.add(object);
      setPaint(getModelMaterials(), paint);
      // Stays dark while switching between models
      studio.setLight(isVehicle, ease(darkness));
      studio.setShadow(isFirst && isAnimated ? 0 : 1);
      if (!isAnimated) finishScene();
      if (isFirst && isAnimated) glideTo(box);
      else studio.place(box);

      renderer.toneMapping = getToneMapping(isVehicle);
      renderer.shadowMap.needsUpdate = true;
      // The first one glides into view
      if (isFirst ? !isAnimated : !isSameModel) resetView();
      if (!isSameModel) distance = pace = 0;

      rollWheels = isVehicle ? createWheelRoller(object) : undefined;
      rollWheels?.(distance);
      studio.drive(distance);
      requestRender();

      lamps = [isVehicle ? createLamps(object, box.min.y) : undefined, createLightEffects(object, box.min.y)].filter((item) => !!item);
      for (const { group } of lamps) scene.add(group);
      isLit = false;

      return { hasWheels: !!rollWheels, hasLamps: lamps.length > 0, hasPaint: getModelMaterials().some(isPaint), isVehicle };
    },

    /** Vehicles stay where they are until the files are loaded. Without a name, they are in the plain room. */
    async setScenery(name: SceneryName | undefined, filesUrl: string, isAnimated = false) {
      const request = ++sceneryRequest;
      nextScenery?.dispose();
      nextScenery = undefined;

      if (name && name !== sceneryName) {
        const isWanted = () => request === sceneryRequest;
        const loaded = await studio.loadScenery(name, filesUrl, isWanted, isAppearing);
        if (!loaded) return;

        // The floor doesn't reflect them
        for (const object of [studio.sky, loaded.group]) await compile(object, true, [null]);
        if (!isWanted()) {
          loaded.dispose();
          return;
        }

        nextScenery = loaded;
      }

      isOutside = !!name;
      if (!isAnimated) finishScene();
    },

    /** For a prepared model that is not needed anymore */
    discard({ object }: PreparedModel) {
      disposeModel(object);
    },

    setDriving(value: boolean) {
      isDriving = value;
    },

    setLamps(isOn: boolean) {
      if (!lamps.length) return;

      isLit = isOn;
      // Otherwise they would shine before the model is there
      if (!sweep) toggleLamps();
      requestRender();
    },

    /** Also for the next models */
    setPaint(color: string) {
      paint = color;
      setPaint(getModelMaterials(), color);
      requestRender();
    },

    setWireframe(wireframe: boolean) {
      getModelMaterials().forEach((material) => Object.assign(material, { wireframe }));
      requestRender();
    },

    setColorStyle(name: ColorStyleName) {
      colors.setStyle(name);
      requestRender();
    },

    setVignette(isOn: boolean) {
      colors.setVignette(isOn);
      requestRender();
    },

    /** Like after rain */
    setReflectiveRoads(isOn: boolean) {
      lens.setReflectiveRoads(isOn);
      requestRender();
    },

    /** Only the model is sharp */
    setDepthOfField(isOn: boolean) {
      lens.setDepthOfField(isOn);
      requestRender();
    },

    zoom(direction: 1 | -1) {
      stopGlide();

      const offset = camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).add(offset.multiplyScalar(direction > 0 ? 1 / ZOOM_STEP : ZOOM_STEP));
      controls.update();
    },

    resize(width: number, height: number) {
      if (!width || !height) return;

      resolution.resize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      requestRender();
    },

    /** Only draws when something has moved, a still model costs nothing */
    setRunning(isRunning: boolean) {
      renderer.setAnimationLoop(
        isRunning
          ? (time) => {
              updateControls();

              const duration = time - lastTime;
              const seconds = Math.min(duration / 1000, MAX_FRAME_TIME);
              lastTime = time;
              animate(seconds);
              dim(seconds);
              changeScene(seconds);
              pulse(seconds);
              drive(seconds);
              if (!hasChanged) return;

              hasChanged = false;
              resolution.check(duration);
              render();
            }
          : null,
      );
    },

    /** Image of the current view */
    async capture() {
      finishSweep();
      dim(NIGHTFALL);
      finishScene();
      glide?.advance(SWEEP_DURATION);
      stopGlide();

      // The picture itself is drawn right away, only saving it takes longer
      const photo = takePhoto(renderer, scene, camera, 'model', hasShaders() ? finishPhoto : undefined);
      requestRender();

      return photo;
    },

    dispose() {
      renderer.setAnimationLoop(null);
      // Stops loading
      sceneryRequest++;
      nextScenery?.dispose();
      stopGlide();
      clear();
      controls.dispose();
      studio.dispose();
      colors.dispose();
      lens.dispose();
      screen.dispose();
      renderer.dispose();
      // Browsers only allow a few of them at the same time
      renderer.forceContextLoss();
    },
  };
}

/** Moves a value to its target, but not further than one step */
const approach = (value: number, target: number, step: number) => (value < target ? Math.min(value + step, target) : Math.max(value - step, target));

/** Keeps shiny paint from turning into a flat area, but it would make dark skins even darker */
const getToneMapping = (isVehicle: boolean) => (isVehicle ? NeutralToneMapping : NoToneMapping);

/** Brings the whole box into view, but still lets the camera turn around it */
function createGlide(camera: PerspectiveCamera, controls: OrbitControls, box: Box3) {
  const start = { target: controls.target.clone(), distance: camera.position.distanceTo(controls.target) };
  const end = { target: box.getCenter(new Vector3()), distance: getFitDistance(box, camera) };
  let time = 0;

  /** Returns the progress from 0 to 1 */
  const advance = (seconds: number) => {
    time += seconds;
    const progress = Math.min(time / SWEEP_DURATION, 1);
    const direction = camera.position.clone().sub(controls.target).normalize();

    controls.target.lerpVectors(start.target, end.target, ease(progress));
    camera.position.copy(controls.target).addScaledVector(direction, MathUtils.lerp(start.distance, end.distance, ease(progress)));
    controls.update(0);

    return progress;
  };

  return { advance };
}

/** Distance at which all corners of the box are visible */
function getFitDistance(box: Box3, camera: PerspectiveCamera) {
  const tangent = Math.tan((camera.fov * Math.PI) / 360);
  const right = new Vector3(0, 1, 0).cross(VIEW_DIRECTION).normalize();
  const up = VIEW_DIRECTION.clone().cross(right);
  const half = box.getSize(new Vector3()).divideScalar(2);
  let distance = 0;

  for (const x of [-half.x, half.x]) {
    for (const y of [-half.y, half.y]) {
      for (const z of [-half.z, half.z]) {
        const corner = new Vector3(x, y, z);
        const width = Math.abs(corner.dot(right)) / (tangent * camera.aspect);
        const height = Math.abs(corner.dot(up)) / tangent;
        distance = Math.max(distance, Math.max(width, height) * MARGIN + corner.dot(VIEW_DIRECTION));
      }
    }
  }

  return distance;
}
