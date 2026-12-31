import { Frustum, HalfFloatType, NoToneMapping, PerspectiveCamera, Plane, PMREMGenerator, Vector3, WebGLRenderTarget, type Scene, type WebGLRenderer } from 'three';
import { compilePrograms } from '../model/scenery/programs';

/** Meters, further away nothing can be recognized in the paint of a vehicle */
const NEAR = 0.3;
const FAR = 600;

const everywhere = new Plane(new Vector3(), Infinity);
/** The picture shows all directions, so nothing is out of sight */
const ALL_DIRECTIONS = new Frustum(everywhere, everywhere, everywhere, everywhere, everywhere, everywhere);

type ShowObjects = (frustum: Frustum, camera: Vector3) => void;

/** What the vehicles reflect: only the sky at first, and the real map around them once it is loaded */
export function createReflections(renderer: WebGLRenderer, scene: Scene, place: Vector3) {
  const generator = new PMREMGenerator(renderer);
  let current: WebGLRenderTarget | undefined;

  const capture = () => {
    const next = generator.fromScene(scene, 0, NEAR, FAR, { position: place });
    current?.dispose();
    current = next;
    scene.environment = next.texture;
  };

  capture();

  return {
    /** The vehicles have to be hidden, they would only see themselves from the inside */
    async update(showObjects: ShowObjects, isWanted: () => boolean) {
      const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
      // The view would stand still otherwise
      await compilePrograms(renderer, scene, { camera: new PerspectiveCamera(), scene, target, toneMapping: NoToneMapping });
      target.dispose();
      if (!isWanted()) return;

      showObjects(ALL_DIRECTIONS, place);
      capture();
    },

    dispose() {
      current?.dispose();
      generator.dispose();
    },
  };
}
