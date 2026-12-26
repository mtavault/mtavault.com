import { Box3, Mesh, NeutralToneMapping, NoToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Object3D } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildModel, createWheelRoller, disposeModel, getMaterials, isVehicleModel } from './build';
import type { DffModel } from './dff';
import { createLamps } from './lamps';
import { createStudio } from './studio';
import type { TextureImage } from './txd';

const FIELD_OF_VIEW = 35;
const MARGIN = 1.2;
const ZOOM_STEP = 1.3;
const MAX_PIXEL_RATIO = 2;

/** Meters per second, slow enough to still see the rims */
const DRIVING_SPEED = 1.5;
/** Seconds, so that nothing jumps after the page was in the background */
const MAX_FRAME_TIME = 0.1;

/** From the front, slightly to the side and from above */
const VIEW_DIRECTION = new Vector3(-0.75, 0.42, -1).normalize();

export type ModelViewer = ReturnType<typeof createModelViewer>;

/** Everything that needs three.js, only load it in the browser and when it is needed */
export function createModelViewer(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 16 / 9);
  const scene = new Scene();
  const studio = createStudio(renderer, scene);
  renderer.shadowMap.enabled = true;
  // Neither the model nor the light moves, drawing the shadow once is enough
  renderer.shadowMap.autoUpdate = false;

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.autoRotateSpeed = 1;

  let model: Object3D | undefined;
  let hasChanged = true;
  let rollWheels: ReturnType<typeof createWheelRoller>;
  let lamps: ReturnType<typeof createLamps>;
  let isDriving = false;
  let distance = 0;
  let lastTime = 0;

  const requestRender = () => {
    hasChanged = true;
  };
  controls.addEventListener('change', requestRender);

  const resetView = () => {
    if (!model) return;

    const box = new Box3().setFromObject(model);
    const center = box.getCenter(new Vector3());
    const size = Math.max(box.getSize(new Vector3()).length(), 0.01);

    camera.position.copy(center).addScaledVector(VIEW_DIRECTION, getFitDistance(box, camera));
    camera.near = size / 100;
    camera.far = size * 50;
    camera.updateProjectionMatrix();

    controls.target.copy(center);
    controls.minDistance = size / 10;
    controls.maxDistance = size * 8;
    controls.update();
    requestRender();
  };

  const drive = (time: number) => {
    const seconds = Math.min((time - lastTime) / 1000, MAX_FRAME_TIME);
    lastTime = time;
    if (!isDriving || !rollWheels) return;

    distance += seconds * DRIVING_SPEED;
    rollWheels(distance);
    studio.drive(distance);
    requestRender();
  };

  const clear = () => {
    if (!model) return;

    scene.remove(model);
    disposeModel(model);
    model = undefined;

    if (!lamps) return;

    scene.remove(lamps.group);
    lamps.dispose();
    lamps = undefined;
  };

  return {
    controls,
    resetView,

    show(dff: DffModel, images: Map<string, TextureImage>) {
      clear();
      model = buildModel(dff, images);
      if (new Box3().setFromObject(model).isEmpty()) throw new Error('There is nothing to see in this model');

      scene.add(model);
      const isVehicle = isVehicleModel(dff);
      studio.setLight(isVehicle);
      studio.place(model);
      // Keeps shiny paint from turning into a flat area, but it would make dark skins even darker
      renderer.toneMapping = isVehicle ? NeutralToneMapping : NoToneMapping;
      renderer.shadowMap.needsUpdate = true;
      resetView();

      rollWheels = isVehicle ? createWheelRoller(model) : undefined;
      distance = 0;
      studio.drive(distance);

      lamps = isVehicle ? createLamps(model, new Box3().setFromObject(model).min.y) : undefined;
      if (lamps) scene.add(lamps.group);

      return { triangles: countTriangles(model), hasWheels: !!rollWheels, hasLamps: !!lamps };
    },

    setDriving(value: boolean) {
      isDriving = value;
    },

    setLamps(isOn: boolean) {
      if (!lamps) return;

      lamps.toggle(isOn);
      studio.setLight(true, isOn);
      requestRender();
    },

    setWireframe(wireframe: boolean) {
      model?.traverse((object) => {
        if (object instanceof Mesh) getMaterials(object).forEach((material) => Object.assign(material, { wireframe }));
      });
      requestRender();
    },

    zoom(direction: 1 | -1) {
      const offset = camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).add(offset.multiplyScalar(direction > 0 ? 1 / ZOOM_STEP : ZOOM_STEP));
      controls.update();
    },

    resize(width: number, height: number) {
      if (!width || !height) return;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      requestRender();
    },

    /** Only draws when something has moved, a still model costs nothing */
    setRunning(isRunning: boolean) {
      renderer.setAnimationLoop(
        isRunning
          ? (time) => {
              controls.update();
              drive(time);
              if (!hasChanged) return;

              hasChanged = false;
              renderer.render(scene, camera);
            }
          : null,
      );
    },

    /** Image of the current view */
    async capture(width: number, height: number): Promise<File> {
      const shot = camera.clone();
      shot.aspect = width / height;
      shot.updateProjectionMatrix();

      const previous = { width: canvas.width, height: canvas.height };
      renderer.setDrawingBufferSize(width, height, 1);
      renderer.render(scene, shot);
      // Has to start before the canvas is drawn again, it would be empty otherwise
      const image = new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.95));

      const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
      renderer.setDrawingBufferSize(previous.width / pixelRatio, previous.height / pixelRatio, pixelRatio);
      renderer.render(scene, camera);

      const blob = await image;
      if (!blob) throw new Error('The image could not be created');

      return new File([blob], 'model', { type: blob.type });
    },

    dispose() {
      renderer.setAnimationLoop(null);
      clear();
      controls.dispose();
      studio.dispose();
      renderer.dispose();
      // Browsers only allow a few of them at the same time
      renderer.forceContextLoss();
    },
  };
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

function countTriangles(model: Object3D) {
  let triangles = 0;
  model.traverse((object) => {
    if (object instanceof Mesh) triangles += (object.geometry.index?.count ?? 0) / 3;
  });

  return triangles;
}
