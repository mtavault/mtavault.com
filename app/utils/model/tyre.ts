import type { TextureImage } from './txd';

/** Texture of the game that most vehicles use for their tyres */
export const TYRE_TEXTURE = 'vehicletyres128';

const CELL_SIZE = 64;
const CELLS = 4;

/** Rows of blocks from one end of a cell to the other, they continue in the next cell */
const TREAD_ROWS = 4;
const GROOVE_WIDTH = 0.16;
const SIDE_GROOVES = [0.3, 0.7];

const TREAD = 56;
const GROOVE = 18;
const SIDEWALL = 80;
const SIDEWALL_EDGE = 40;
/** Bright line where the tyre ends and the rim starts */
const BEAD = 130;
const BEAD_START = 0.85;

let tyre: TextureImage | undefined;

/**
 * Without the picture of the game, tyres would be plain black and their shape hard to see, so this draws another one.
 * Like the original, it has four by four cells: the tread is in the first and third column, the sidewall next to it.
 */
export function getTyre(): TextureImage {
  return (tyre ??= createTyre());
}

function createTyre(): TextureImage {
  const size = CELL_SIZE * CELLS;
  const pixels = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const isTread = Math.floor(x / CELL_SIZE) % 2 === 0;
      const brightness = isTread ? getTread(toUnit(x), toUnit(y)) : getSidewall(toUnit(y));

      pixels.set([brightness, brightness, brightness, 255], (y * size + x) * 4);
    }
  }

  return { width: size, height: size, pixels };
}

/** From 0 to 1 within each of the cells */
const toUnit = (pixel: number) => ((pixel % CELL_SIZE) + 0.5) / CELL_SIZE;

function getTread(x: number, y: number) {
  const isSideGroove = SIDE_GROOVES.some((groove) => Math.abs(x - groove) < GROOVE_WIDTH / 4);
  // The blocks in the middle are moved by half a block
  const isMiddle = x > SIDE_GROOVES[0]! && x < SIDE_GROOVES[1]!;
  const row = (y * TREAD_ROWS + (isMiddle ? 0.5 : 0)) % 1;

  return isSideGroove || row < GROOVE_WIDTH ? GROOVE : TREAD;
}

/** From the tread at 0 to the rim at 1 */
function getSidewall(y: number) {
  if (y > BEAD_START) return BEAD;

  // Round, so both edges are darker
  return SIDEWALL_EDGE + (SIDEWALL - SIDEWALL_EDGE) * Math.sin((y / BEAD_START) * Math.PI);
}
