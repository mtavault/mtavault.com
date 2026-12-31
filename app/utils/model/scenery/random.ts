/** The same numbers every time, so a landscape always looks the same */
export function createRandom(seed: number) {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export type Noise = (x: number, along: number, cell: number) => number;

/** Smooth values from 0 to 1, the end of the landscape continues at its start */
export function createNoise(seed: number, length: number): Noise {
  const getCorner = (x: number, along: number) => createRandom(seed + x * 7919 + along * 104729)();
  const cache = new Map<string, number>();
  const getValue = (x: number, along: number) => {
    const key = `${x}/${along}`;
    const value = cache.get(key) ?? getCorner(x, along);
    cache.set(key, value);

    return value;
  };

  return (x, along, cell) => {
    const rows = Math.max(Math.round(length / cell), 1);
    const row = (along / length) * rows;
    const column = x / cell;
    const [left, top] = [Math.floor(column), Math.floor(row)];
    const [across, down] = [smooth(column - left), smooth(row - top)];
    const wrap = (value: number) => ((value % rows) + rows) % rows;
    // Every size of cells needs its own values
    const offset = rows * 1000;

    const upper = mix(getValue(left + offset, wrap(top)), getValue(left + 1 + offset, wrap(top)), across);
    const lower = mix(getValue(left + offset, wrap(top + 1)), getValue(left + 1 + offset, wrap(top + 1)), across);

    return mix(upper, lower, down);
  };
}

export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

const smooth = (value: number) => value * value * (3 - 2 * value);

/** From 0 at the start to 1 at the end */
export const fade = (value: number, start: number, end: number) => smooth(Math.min(Math.max((value - start) / (end - start), 0), 1));
