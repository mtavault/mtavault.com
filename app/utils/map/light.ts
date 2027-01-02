import { Color, MathUtils, SRGBColorSpace } from 'three';
import type { DffGeometry } from '../model/dff';
import { isSolid } from './opacity';
import type { SceneLook } from './types';

/** Below this, the baked light is empty and would make the whole model black */
const MIN_BRIGHTNESS = 8;

/** Screens show dark places darker than the game does, nobody could see how a map is built at night */
const NIGHT_LIFT = 0.14;
/** Below 1, dark colors get brighter. Together with a small lift, the view has more contrast than with a large one. */
const NIGHT_GAMMA = 0.8;

/** From 0 during the day to 1 at night, which starts at 20:00 and ends at 7:00 */
export const getDarkness = (hour: number) => (hour >= 12 ? Math.min(Math.max(hour - 20, 0), 1) : Math.min(Math.max(7 - hour, 0), 1));

export const toColor = ([red, green, blue]: number[]) => new Color().setRGB(red! / 255, green! / 255, blue! / 255, SRGBColorSpace);

/** Above 0, so that a black sky stays black */
const NIGHT_SKY_GAMMA = 0.6;
/** Brighter colors look far more intense, this much of it is taken away again */
const NIGHT_SKY_GRAY = 0.5;

/** The sky, which is also the color of the fog. At night it gets brighter like everything else, fog would look like darkness otherwise. */
export function toSkyColor(color: number[], hour: number) {
  const darkness = getDarkness(hour);
  const gamma = MathUtils.lerp(1, NIGHT_SKY_GAMMA, darkness);
  const brighter = color.map((channel) => (channel / 255) ** gamma * 255);
  const highest = Math.max(...brighter);

  return toColor(brighter.map((channel) => MathUtils.lerp(channel, highest, darkness * NIGHT_SKY_GRAY)));
}

/** The baked light at the time of the map with the opacity of every vertex, undefined if the model has none */
export function getBakedLight({ colors, nightColors }: DffGeometry, { hour, ambient }: SceneLook) {
  // Black that fades out is meant to be black, like a shadow
  if (!colors || (isEmpty(colors) && !isFading(colors))) return;

  const nightAmount = getDarkness(hour);
  const darkness = nightColors ? nightAmount : 0;
  const lift = nightAmount * NIGHT_LIFT;
  const gamma = MathUtils.lerp(1, NIGHT_GAMMA, nightAmount);
  const light = new Float32Array(colors.length);
  const color = new Color();

  for (let i = 0; i < colors.length / 4; i++) {
    const [red, green, blue] = [0, 1, 2].map((channel) => {
      const day = colors[i * 4 + channel]!;
      const night = nightColors?.[i * 4 + channel] ?? day;

      const value = (day + (night - day) * darkness + ambient[channel]!) / 255;

      return Math.min(lift + value ** gamma * (1 - lift), 1);
    }) as [number, number, number];

    color.setRGB(red, green, blue, SRGBColorSpace).toArray(light, i * 4);

    const opacity = colors[i * 4 + 3]!;
    const nightOpacity = nightColors?.[i * 4 + 3] ?? opacity;
    light[i * 4 + 3] = (opacity + (nightOpacity - opacity) * darkness) / 255;
  }

  return light;
}

const isFading = (colors: Uint8Array) => colors.some((value, index) => index % 4 === 3 && !isSolid(value / 255));

function isEmpty(colors: Uint8Array) {
  let total = 0;
  for (let i = 0; i < colors.length; i += 4) total += colors[i]! + colors[i + 1]! + colors[i + 2]!;

  return total / ((colors.length / 4) * 3) <= MIN_BRIGHTNESS;
}
