import { Group, PointLight, Vector3, type PMREMGenerator, type WebGLRenderer } from 'three';
import { createBreaks } from './breaks';
import type { SceneryName } from './index';
import { createLook } from './looks';
import { loadScenery, type LoadedScenery } from './meshes';
import { createSky } from './sky';
import type { Look, Scenery } from './types';
import { createSurroundingsCamera, type Surroundings } from './surroundings';
import { applyLook, createSceneryUniforms } from './uniforms';

/** Slightly below the vehicle, its shadow would flicker otherwise */
const DEPTH = 0.012;
/** Wider vehicles than this get a larger scenery */
const MAX_VEHICLE_WIDTH = 4;

/** How bright a lamp shines on the vehicle, the scenery has its own light */
const LAMP_INTENSITY = 55;
/** The closest ones, all others are too far away */
const LAMPS_ON_VEHICLE = 2;

export type ReadyScenery = LoadedScenery & { surroundings: Surroundings };

/** Shows one scenery at a time around a vehicle and moves it */
export function createStage(renderer: WebGLRenderer, generator: PMREMGenerator) {
  const uniforms = createSceneryUniforms();
  const sky = createSky(uniforms);
  const group = new Group().add(sky);
  group.visible = false;
  // Not part of the group. Hiding a light changes all materials, which takes a while.
  const lights = Array.from({ length: LAMPS_ON_VEHICLE }, () => new PointLight('#ffffff', 0));

  let current: ReadyScenery | undefined;
  let look = createLook();
  let distance = 0;

  const updateTravel = (loaded: LoadedScenery | undefined = current) => {
    if (!loaded) return;

    const { start, length } = loaded.scenery;
    uniforms.sceneryTravel.value = (start + distance / uniforms.sceneryScale.value) % length;
  };

  /** The closest lamps shine on the vehicle */
  const updateLamps = () => {
    const scale = uniforms.sceneryScale.value;
    const strength = LAMP_INTENSITY * scale ** 2 * uniforms.sceneryDarkness.value * uniforms.sceneryAmount.value;
    const closest = current && strength ? getClosestLamps(current.scenery, uniforms.sceneryTravel.value) : [];
    // The next lamp takes over a light without being seen, as it is off at this moment
    const limit = closest[LAMPS_ON_VEHICLE]?.position.lengthSq();

    lights.forEach((light, index) => {
      const lamp = closest[index];
      if (!lamp || !limit) {
        light.intensity = 0;
        return;
      }

      light.color.copy(lamp.color);
      light.intensity = strength * (1 - lamp.position.lengthSq() / limit);
      light.position.copy(lamp.position).multiplyScalar(scale).add(uniforms.sceneryCenter.value);
    });
  };

  const camera = createSurroundingsCamera({
    renderer,
    generator,
    uniforms,
    sky,
    stage: group,
    apply(loaded) {
      applyLook(uniforms, loaded.scenery.look);
      updateTravel(loaded);
    },
    restore() {
      applyLook(uniforms, look);
      updateTravel();
    },
  });

  return {
    sky,
    group,
    lights,
    uniforms,

    /** Of the current scenery */
    getLook: (): Look => look,

    /** Everything that can be in front of something else */
    getSolidMeshes: () => current?.meshes.filter(({ customDepthMaterial }) => customDepthMaterial) ?? [],

    /** What the vehicle reflects, nothing before the first scenery */
    getSurroundings: () => current?.surroundings,

    /** Does everything that takes long in small steps, so using it doesn't stop the picture. Returns nothing if it is not wanted anymore. */
    async load(name: SceneryName, filesUrl: string, isWanted: () => boolean, isBusy: () => boolean): Promise<ReadyScenery | undefined> {
      const takeBreak = createBreaks(isBusy);
      const loaded = await loadScenery(name, filesUrl, uniforms, renderer, takeBreak, isWanted);
      if (!loaded) return;

      const surroundings = await camera.take(loaded, takeBreak, isWanted);
      if (!surroundings) {
        loaded.dispose();
        return;
      }

      return {
        ...loaded,
        surroundings,
        dispose() {
          loaded.dispose();
          surroundings.dispose();
        },
      };
    },

    /** Replaces the scenery, the previous one can't be used anymore */
    use(next: ReadyScenery) {
      if (current) group.remove(current.group);
      current?.dispose();

      current = next;
      look = next.scenery.look;
      group.add(next.group);
      applyLook(uniforms, look);
      updateTravel();
      updateLamps();
    },

    place(center: Vector3, width: number) {
      const scale = Math.max(width / MAX_VEHICLE_WIDTH, 1);

      group.position.copy(center);
      group.position.y -= DEPTH * scale;
      group.scale.setScalar(scale);
      uniforms.sceneryCenter.value.copy(center);
      uniforms.sceneryScale.value = scale;
      updateLamps();
    },

    /** From 0 to 1 */
    setAmount(amount: number) {
      group.visible = amount > 0;
      uniforms.sceneryAmount.value = amount;
      updateLamps();
    },

    /** From 0 at day to 1 at night, which also turns on the lamps */
    setDarkness(darkness: number) {
      uniforms.sceneryDarkness.value = darkness;
      updateLamps();
    },

    drive(newDistance: number) {
      distance = newDistance;
      updateTravel();
      updateLamps();
    },

    dispose() {
      current?.dispose();
      camera.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
    },
  };
}

/** From the view of the vehicle, the closest copy of every lamp */
function getClosestLamps({ lamps, lane, length }: Scenery, travel: number) {
  return lamps
    .map(({ position: { x, y, z }, color }) => {
      const along = z + travel;

      return { position: new Vector3(x - lane, y, along - Math.round(along / length) * length), color };
    })
    .sort((a, b) => a.position.lengthSq() - b.position.lengthSq());
}
