import { Color } from 'three';
import type { Look } from './types';

/** The values are what the graphics card works with, not the ones of an image */
export const createLook = (changes: Partial<Look> = {}): Look => ({
  haze: new Color(0.86, 0.66, 0.42),
  sky: new Color(0.42, 0.55, 0.62),
  zenith: new Color(0.1, 0.25, 0.5),
  daylight: new Color(1.14, 1.09, 1.01),
  dayLift: 0.33,
  sunlight: new Color('#ffe2b8'),
  moonlight: new Color('#ffe9d6'),
  dayLight: { sky: 0.25, sun: 3.4, fill: 0, reflections: 1.15 },
  nightLight: { sky: 0.2, sun: 0.4, fill: 0.12, reflections: 2.2 },
  shadow: 0.55,
  nightHaze: new Color(0.012, 0.01, 0.011),
  nightGlow: new Color(0.1, 0.045, 0.022),
  nightLift: new Color(0.07, 0.075, 0.12),
  neon: 0,
  hazeStart: 45,
  clouds: 0.6,
  hills: 1,
  hasSkyline: false,
  ...changes,
});

/** Without any lamps, the moon has to be bright enough to see something */
export const MOONLIGHT: Partial<Look> = {
  nightHaze: new Color(0.012, 0.016, 0.028),
  nightGlow: new Color(0.02, 0.026, 0.045),
  nightLift: new Color(0.17, 0.2, 0.29),
  moonlight: new Color('#a9c0ff'),
  nightLight: { sky: 0.3, sun: 1.3, fill: 0.15, reflections: 2 },
};
