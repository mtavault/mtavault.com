import { Color, type Vector3 } from 'three';
import type { Glow, SceneryObject } from './types';

/** Lights of a traffic light that face the same direction, stored in the models of the game */
export type Signal = { model: string; back: Vector3; red: Vector3; green: Vector3 };

const COLORS = { red: new Color(1, 0.05, 0.03), green: new Color(0.05, 1, 0.3) };
const SIZE = 0.65;

/** Green along the street, red for everyone else */
export function createSignals(objects: SceneryObject[], signals: Signal[]): Glow[] {
  return signals.flatMap(({ model, back, red, green }) => {
    const places = objects.find((object) => object.model === model)!.places;

    return places.map((place) => {
      const direction = back.clone().transformDirection(place);
      const isAlong = Math.abs(direction.z) > Math.abs(direction.x);

      return { position: (isAlong ? green : red).clone().applyMatrix4(place), color: isAlong ? COLORS.green : COLORS.red, size: SIZE, isAlwaysOn: true };
    });
  });
}
