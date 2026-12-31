import { PMREMGenerator, Scene, Vector3, type Group, type Texture, type WebGLRenderer } from 'three';
import { SCENERY_RADIUS } from './shaders';
import type { SceneryUniforms } from './uniforms';

/** Where the light arrives, about as high as a car */
const HEIGHT = 1.1;
/** Slightly blurred, as the reflections don't move while driving */
const BLUR = 0.02;

export type Surroundings = { day: Texture; night: Texture; dispose: () => void };

/** What a vehicle sees all around it. It is lit by this and also reflects it, so it looks like a part of the scenery. */
export function captureSurroundings(renderer: WebGLRenderer, group: Group, uniforms: SceneryUniforms): Surroundings {
  const { parent, visible } = group;
  const { sceneryAmount, sceneryDarkness, sceneryCenter, sceneryScale } = uniforms;
  const [amount, darkness] = [sceneryAmount.value, sceneryDarkness.value];
  const generator = new PMREMGenerator(renderer);
  // Without the vehicle and the room
  const scene = new Scene().add(group);

  const capture = (newDarkness: number) => {
    const scale = sceneryScale.value;
    const position = new Vector3(0, HEIGHT * scale, 0).add(sceneryCenter.value);
    sceneryDarkness.value = newDarkness;

    return generator.fromScene(scene, BLUR, 0.1, SCENERY_RADIUS * 1.5 * scale, { position });
  };

  group.visible = true;
  sceneryAmount.value = 1;
  const targets = [capture(0), capture(1)] as const;

  group.visible = visible;
  sceneryAmount.value = amount;
  sceneryDarkness.value = darkness;
  parent?.add(group);
  generator.dispose();

  return { day: targets[0].texture, night: targets[1].texture, dispose: () => targets.forEach((target) => target.dispose()) };
}
