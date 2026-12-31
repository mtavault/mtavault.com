import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

/** Position, rotation, scale and opacity */
export const PLACE_SIZE = 8;

/** Up is Z in the game and Y in the browser */
const AXES = new Matrix4().makeRotationX(-Math.PI / 2);

/** From the world of the game to the view, which starts at the origin. Large numbers would let everything shake. */
export const toView = ([x, y, z]: number[], origin: Vector3) => new Vector3(x! - origin.x, y! - origin.y, z! - origin.z).applyMatrix4(AXES);

export function toMatrix(places: number[], index: number, origin: Vector3) {
  const [x, y, z, rx, ry, rz, scale] = places.slice(index * PLACE_SIZE, (index + 1) * PLACE_SIZE) as [number, number, number, number, number, number, number];
  const rotation = new Euler(MathUtils.degToRad(rx), MathUtils.degToRad(ry), MathUtils.degToRad(rz), 'ZXY');

  return AXES.clone().multiply(new Matrix4().compose(new Vector3(x, y, z).sub(origin), new Quaternion().setFromEuler(rotation), new Vector3(scale, scale, scale)));
}
