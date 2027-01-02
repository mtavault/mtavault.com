import { Color, Vector3, type Matrix4, type Object3D } from 'three';
import { createGlows } from '../model/light-effects';
import { findLamps, getLampMaterials, LAMPS, MIN_GLOW_SIZE, shineLamps, type LampType } from '../model/lamps';
import type { Beam } from './lamps';

/** How the lamps light up what is in front of them. Distances in meters, the edge is the cosine of the angle where the light ends. */
const BEAMS: Record<LampType, { range: number; brightness: number; edge: number; slope: number }> = {
  head: { range: 30, brightness: 2.2, edge: 0.8, slope: -0.1 },
  tail: { range: 5, brightness: 0.8, edge: 0.1, slope: -0.4 },
};

/** Maps are darker than the model pages, the glow would hide the front of the vehicle and make its fog lights look turned on */
const GLOW: Record<LampType, { brightness: number; scale: number }> = { head: { brightness: 0.45, scale: 0.65 }, tail: { brightness: 0.8, scale: 1 } };

/** The headlights and taillights of all vehicles of one model. The vehicle has the axes of the game, where the front points to Y. */
export function createVehicleLamps(model: Object3D, matrices: Matrix4[], maxDistance: number) {
  const lamps = findLamps(model);
  if (!lamps.length) return;

  const materials = getLampMaterials(model);
  const getDirection = (type: LampType, matrix: Matrix4, slope = 0) => new Vector3(0, -LAMPS[type].direction, slope).transformDirection(matrix);

  const glows = createGlows(
    matrices.flatMap((matrix) =>
      lamps.map(({ type, position, size }) => ({
        position: position.clone().applyMatrix4(matrix),
        color: new Color(LAMPS[type].color).multiplyScalar(GLOW[type].brightness),
        size: (LAMPS[type].glow / 2) * GLOW[type].scale * Math.max(size, MIN_GLOW_SIZE),
        range: 0,
        direction: getDirection(type, matrix),
      })),
    ),
    maxDistance,
  );
  glows.visible = false;

  /** One for both sides, they overlap after a few meters anyway */
  const getBeam = (type: LampType, matrix: Matrix4): Beam | undefined => {
    const largest = lamps.filter((lamp) => lamp.type === type && lamp.size === 1);
    if (!largest.length) return;

    const { range, brightness, edge, slope } = BEAMS[type];
    const middle = largest.reduce((sum, { position }) => sum.add(position), new Vector3()).divideScalar(largest.length);

    return { position: middle.applyMatrix4(matrix), direction: getDirection(type, matrix, slope), color: new Color(LAMPS[type].color).multiplyScalar(brightness), range, edge };
  };

  return {
    glows,
    beams: matrices.flatMap((matrix) => [getBeam('head', matrix), getBeam('tail', matrix)]).filter((beam) => !!beam),

    toggle(isOn: boolean) {
      glows.visible = isOn;
      shineLamps(materials, isOn);
    },

    dispose() {
      glows.geometry.dispose();
      glows.material.dispose();
    },
  };
}

export type VehicleLamps = NonNullable<ReturnType<typeof createVehicleLamps>>;
