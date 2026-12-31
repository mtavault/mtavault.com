import { Color, Vector3 } from 'three';
import type { Look } from './types';

export type SceneryUniforms = ReturnType<typeof createSceneryUniforms>;

/** Shared by the sky and everything on the ground */
export const createSceneryUniforms = () => ({
  sceneryAmount: { value: 0 },
  sceneryCenter: { value: new Vector3() },
  sceneryScale: { value: 1 },
  /** Always less than the length of the scenery */
  sceneryTravel: { value: 0 },
  sceneryDarkness: { value: 0 },
  hazeColor: { value: new Color() },
  skyColor: { value: new Color() },
  zenithColor: { value: new Color() },
  daylight: { value: new Color() },
  dayLift: { value: 0 },
  nightHaze: { value: new Color() },
  nightGlow: { value: new Color() },
  nightLift: { value: new Color() },
  neon: { value: 0 },
  hazeStart: { value: 0 },
  clouds: { value: 0 },
  hills: { value: 0 },
  skyline: { value: 0 },
});

export function applyLook(uniforms: SceneryUniforms, look: Look) {
  uniforms.hazeColor.value.copy(look.haze);
  uniforms.skyColor.value.copy(look.sky);
  uniforms.zenithColor.value.copy(look.zenith);
  uniforms.daylight.value.copy(look.daylight);
  uniforms.dayLift.value = look.dayLift;
  uniforms.nightHaze.value.copy(look.nightHaze);
  uniforms.nightGlow.value.copy(look.nightGlow);
  uniforms.nightLift.value.copy(look.nightLift);
  uniforms.neon.value = look.neon;
  uniforms.hazeStart.value = look.hazeStart;
  uniforms.clouds.value = look.clouds;
  uniforms.hills.value = look.hills;
  uniforms.skyline.value = Number(look.hasSkyline);
}
