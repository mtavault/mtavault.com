import { Group, HalfFloatType, NoToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderTarget, type Mesh, type PMREMGenerator, type Texture, type WebGLRenderer } from 'three';
import { pause, type TakeBreak } from './breaks';
import type { LoadedScenery } from './meshes';
import { compilePrograms } from './programs';
import { SCENERY_RADIUS } from './shaders';
import type { SceneryUniforms } from './uniforms';

/** Where the light arrives, about as high as a car */
const HEIGHT = 1.1;
/** Slightly blurred, as the reflections don't move while driving */
const BLUR = 0.02;

export type Surroundings = { day: Texture; night: Texture; dispose: () => void };

type Options = {
  renderer: WebGLRenderer;
  generator: PMREMGenerator;
  uniforms: SceneryUniforms;
  sky: Mesh;
  /** Where the sceneries are shown */
  stage: Group;
  /** Sets the uniforms for another scenery */
  apply: (scenery: LoadedScenery) => void;
  /** Sets them back to the current one */
  restore: () => void;
};

/** What a vehicle sees all around it. It is lit by this and also reflects it, so it looks like a part of the scenery. */
export function createSurroundingsCamera({ renderer, generator, uniforms, sky, stage, apply, restore }: Options) {
  const { sceneryAmount, sceneryDarkness, sceneryCenter, sceneryScale } = uniforms;
  /** Without the vehicle, the room and its lights. The graphics card needs other programs for this than for the normal view. */
  const scene = new Scene();
  const holder = new Group();
  scene.add(holder);
  const camera = new PerspectiveCamera();
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });

  /** Another scenery can be visible in the meantime, so everything is put back before the next frame */
  const borrow = <T>(loaded: LoadedScenery, darkness: number, use: () => T): T => {
    const [amount, previousDarkness] = [sceneryAmount.value, sceneryDarkness.value];
    const skyParent = sky.parent;

    holder.position.copy(stage.position);
    holder.scale.copy(stage.scale);
    holder.add(sky, loaded.group);
    apply(loaded);
    sceneryAmount.value = 1;
    sceneryDarkness.value = darkness;

    try {
      return use();
    } finally {
      holder.clear();
      skyParent?.add(sky);
      sceneryAmount.value = amount;
      sceneryDarkness.value = previousDarkness;
      restore();
      renderer.setRenderTarget(null);
    }
  };

  /** Drawing something for the first time is slow, as all of its data is sent to the graphics card */
  const draw = (loaded: LoadedScenery, mesh: Mesh) =>
    borrow(loaded, 0, () => {
      holder.children.forEach((object) => (object.visible = object === loaded.group));
      loaded.group.children.forEach((object) => (object.visible = object === mesh));
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      [...holder.children, ...loaded.group.children].forEach((object) => (object.visible = true));
    });

  const capture = (loaded: LoadedScenery, darkness: number) =>
    borrow(loaded, darkness, () => {
      const position = new Vector3(0, HEIGHT * sceneryScale.value, 0).add(sceneryCenter.value);

      return generator.fromScene(scene, BLUR, 0.1, SCENERY_RADIUS * 1.5 * sceneryScale.value, { position });
    });

  return {
    /** In small steps, so the page doesn't freeze. Returns nothing if the scenery is not wanted anymore. */
    async take(loaded: LoadedScenery, takeBreak: TakeBreak, isWanted: () => boolean): Promise<Surroundings | undefined> {
      await takeBreak();
      for (const object of [sky, loaded.group]) await compilePrograms(renderer, object, { camera, scene, target, toneMapping: NoToneMapping });

      for (const mesh of loaded.meshes) {
        await takeBreak();
        if (!isWanted()) return;

        draw(loaded, mesh);
      }

      await takeBreak();
      await pause();
      if (!isWanted()) return;
      const day = capture(loaded, 0);

      await takeBreak();
      await pause();
      if (!isWanted()) {
        day.dispose();
        return;
      }
      const night = capture(loaded, 1);

      return {
        day: day.texture,
        night: night.texture,
        dispose: () => {
          day.dispose();
          night.dispose();
        },
      };
    },

    dispose: () => target.dispose(),
  };
}
