import { Matrix4, Quaternion, Vector3 } from 'three';
import type { SceneryObject } from './types';

/** Position and rotation in the world of the game */
type Place = number[];

export type MapObjects = Record<string, { textures: string; places: Place[]; shownAt?: string }>;

/** Turns the axes of the game (Z is up), so that a street from west to east becomes the driving direction */
const AXES = new Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1);

/** Objects from the map files of the game, around a point on the surface of the road */
export function createMapObjects(objects: MapObjects, origin: { x: number; y: number; z: number }): SceneryObject[] {
  return Object.entries(objects).map(([model, { textures, places, shownAt }]) => ({
    model,
    textures,
    shownAt: shownAt as SceneryObject['shownAt'],
    places: places.map(([x, y, z, qx, qy, qz, qw]) => {
      const position = new Vector3(x! - origin.x, y! - origin.y, z! - origin.z);
      // The game stores all rotations the other way around
      const rotation = new Quaternion(-qx!, -qy!, -qz!, qw!);

      return AXES.clone().multiply(new Matrix4().compose(position, rotation, new Vector3(1, 1, 1)));
    }),
  }));
}

/** Where something that is stored in a model ends up */
export const findPoints = (objects: SceneryObject[], model: string, point: Vector3) =>
  objects.filter((object) => object.model === model).flatMap(({ places }) => places.map((place) => point.clone().applyMatrix4(place)));
