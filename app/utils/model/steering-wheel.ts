import type { TextureImage } from './txd';

/** Texture of the game that most vehicles use for their steering wheel */
export const STEERING_TEXTURE = 'vehiclesteering128';

const WHEEL_SIZE = 256;
const COLOR = [30, 31, 35] as const;

const RIM_RADIUS = 0.84;
const RIM_WIDTH = 0.1;
const HUB_RADIUS = 0.26;
const SPOKE_WIDTH = 0.09;

let steeringWheel: TextureImage | undefined;

/**
 * The wheel is only a flat square in most models. Without the picture of the game it would be a solid board, so this draws another one.
 * Like the original, it contains four wheels. A model can use any of them.
 */
export function getSteeringWheel(): TextureImage {
  return (steeringWheel ??= createSteeringWheel());
}

function createSteeringWheel(): TextureImage {
  const size = WHEEL_SIZE * 2;
  const pixels = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = getDistance(toUnit(x), toUnit(y));
      // Smooth edges, one pixel wide
      const alpha = Math.min(1, Math.max(0, 0.5 - (distance * WHEEL_SIZE) / 2));

      pixels.set([...COLOR, alpha * 255], (y * size + x) * 4);
    }
  }

  return { width: size, height: size, pixels };
}

/** From -1 to 1 within each of the wheels */
const toUnit = (pixel: number) => (((pixel % WHEEL_SIZE) + 0.5) / WHEEL_SIZE) * 2 - 1;

/** Distance to the closest part of the wheel, negative inside of it */
function getDistance(x: number, y: number) {
  const radius = Math.hypot(x, y);
  const rim = Math.abs(radius - RIM_RADIUS) - RIM_WIDTH;
  const hub = radius - HUB_RADIUS;
  const sideSpokes = Math.max(Math.abs(y) - SPOKE_WIDTH, radius - RIM_RADIUS);
  const lowerSpoke = Math.max(Math.abs(x) - SPOKE_WIDTH, -y, radius - RIM_RADIUS);

  return Math.min(rim, hub, sideSpokes, lowerSpoke);
}
