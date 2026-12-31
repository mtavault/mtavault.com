import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { TakeBreak } from './breaks';
import { createRandom, mix } from './random';
import { SUN_DIRECTION } from './shaders';
import type { GroundLayer, SceneryObject } from './types';

/** Meters between two points of the ground along the road */
const ROW_SIZE = 2.5;
/** Across the road, the ground needs fewer points in the distance */
const COLUMNS = [0, 1.5, 3, 4.5, 6, 7.5, 9, 11, 13, 15.5, 18, 21, 24.5, 28, 32, 37, 43, 50, 58, 68, 80, 95, 115, 140, 170];

/** Tries to find a free place this often */
const MAX_TRIES = 30;

/** Position on the ground, from the start of the landscape */
type GroundValue = (x: number, along: number) => number;

type LayerOptions = {
  textures: string;
  texture: string;
  /** Size of the texture in meters */
  tile: number;
  from?: number;
  to?: number;
  strength?: GroundValue;
  isWater?: boolean;
  /** Has its own height instead of the one of the ground */
  height?: number;
  /** The texture lies across a lane, its upper end is in the middle of the road */
  laneWidth?: number;
  /** The texture lies across the whole layer */
  isAlong?: boolean;
};

type ScatterOptions = {
  model: string;
  textures: string;
  count: number;
  /** Distance to the middle of the road. Negative values are on the left, both sides are used if it is not set. */
  from: number;
  to: number;
  side?: 'left' | 'right';
  scale: [number, number];
  /** Distance to everything else, for the smallest scale */
  radius: number;
  /** Higher or lower than the ground, for the smallest scale */
  lift?: number;
  /** Only where this is larger than 0.5 */
  where?: GroundValue;
  /** How far the shadow gets, compared to the radius */
  shade?: number;
};

type RowOptions = { model: string; textures: string; x: number; every: number; offset?: number; rotation?: number; lift?: number; scale?: number };

type Blob = { x: number; along: number; radius: number; shade: number };

/** Builds a landscape around a straight road, everything stands on the ground */
export function createLandscape({ length, seed, getHeight, getLight }: { length: number; seed: number; getHeight: GroundValue; getLight: GroundValue }) {
  const random = createRandom(seed);
  const objects: SceneryObject[] = [];
  const blobs: Blob[] = [];
  const layers: LayerOptions[] = [];

  const getDistance = (from: number, to: number) => {
    const distance = Math.abs(from - to) % length;

    return Math.min(distance, length - distance);
  };

  const add = (model: string, textures: string, place: Matrix4) => {
    const existing = objects.find((object) => object.model === model);
    if (existing) existing.places.push(place);
    else objects.push({ model, textures, places: [place] });
  };

  const findPlace = ({ from, to, side, radius, where }: ScatterOptions, scale: number) => {
    for (let i = 0; i < MAX_TRIES; i++) {
      const isLeft = side ? side === 'left' : random() < 0.5;
      const x = mix(from, to, random()) * (isLeft ? -1 : 1);
      const along = random() * length;
      if (where && where(x, along) < 0.5) continue;

      const isFree = blobs.every((blob) => Math.hypot(blob.x - x, getDistance(blob.along, along)) > (blob.radius + radius * scale) * 0.8);
      if (isFree) return { x, along };
    }
  };

  return {
    /** Has to be called for large objects first, small ones fill the gaps */
    scatter(options: ScatterOptions) {
      const { model, textures, count, scale: scales, radius, lift = 0, shade = 0 } = options;

      for (let i = 0; i < count; i++) {
        const scale = mix(...scales, random());
        const place = findPlace(options, scale);
        if (!place) continue;

        const { x, along } = place;
        blobs.push({ ...place, radius: radius * scale, shade });
        add(model, textures, createPlace(x, getHeight(x, along) + lift * scale, along, random() * Math.PI * 2, scale));
      }
    },

    /** The same object again and again next to the road, like poles */
    line({ model, textures, x, every, offset = 0, rotation = 0, lift = 0, scale = 1 }: RowOptions) {
      const count = Math.round(length / every);

      for (let i = 0; i < count; i++) {
        const along = (offset + (i / count) * length) % length;
        add(model, textures, createPlace(x, getHeight(x, along) + lift, along, rotation, scale));
      }
    },

    /** A single object */
    put(model: string, textures: string, { x, along, rotation = 0, lift = 0, scale = 1, radius = 0 }: { x: number; along: number; rotation?: number; lift?: number; scale?: number; radius?: number }) {
      if (radius) blobs.push({ x, along, radius, shade: 0 });
      add(model, textures, createPlace(x, getHeight(x, along) + lift, along, rotation, scale));
    },

    layer(options: LayerOptions) {
      layers.push(options);
    },

    async finish(takeBreak: TakeBreak): Promise<{ objects: SceneryObject[]; ground: GroundLayer[] }> {
      const shades = blobs.filter(({ shade }) => shade > 0);

      /** Darker below trees and rocks */
      const getShadedLight: GroundValue = (x, along) => {
        const shade = shades.reduce((sum, blob) => {
          const radius = blob.radius * blob.shade;
          const distance = Math.hypot(blob.x - x, getDistance(blob.along, along)) / radius;

          return distance < 2 ? sum + Math.exp(-distance * distance * 1.5) : sum;
        }, 0);

        return getLight(x, along) * getSlopeLight(getHeight, x, along, length) * (1 - 0.55 * Math.min(shade, 1));
      };

      // Most points are part of several layers
      const lights = new Map<string, number>();
      const getSharedLight: GroundValue = (x, along) => {
        const key = `${x}/${along}`;
        const light = lights.get(key) ?? getShadedLight(x, along);
        lights.set(key, light);

        return light;
      };

      const ground: GroundLayer[] = [];
      for (const options of layers) ground.push(await createLayer(options, length, getHeight, getSharedLight, takeBreak));

      return { objects, ground };
    },
  };
}

/** Brighter on slopes that face the sun, 1 on flat ground */
function getSlopeLight(getHeight: GroundValue, x: number, along: number, length: number) {
  const across = (getHeight(x + 1, along) - getHeight(x - 1, along)) / 2;
  const ahead = (getHeight(x, (along + 1) % length) - getHeight(x, (along - 1 + length) % length)) / 2;
  const sun = new Vector3(-across, 1, ahead).normalize().dot(SUN_DIRECTION) / SUN_DIRECTION.y;

  return mix(1, Math.max(sun, 0), 0.75);
}

/** The objects of the game have Z as their height */
function createPlace(x: number, y: number, along: number, rotation: number, scale: number) {
  const upright = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0));
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rotation);

  return new Matrix4().compose(new Vector3(x, y, -along), turn.multiply(upright), new Vector3(scale, scale, scale));
}

async function createLayer(options: LayerOptions, length: number, getHeight: GroundValue, getLight: GroundValue, takeBreak: TakeBreak): Promise<GroundLayer> {
  const { textures, texture, tile, from = -170, to = 170, strength, isWater, height, laneWidth, isAlong } = options;
  const columns = [...new Set([...COLUMNS.flatMap((x) => [-x, x]), from, to])].filter((x) => x >= from && x <= to).sort((a, b) => a - b);
  const rows = Math.round(length / ROW_SIZE);
  // The texture continues at the start of the landscape
  const tiles = Math.max(Math.round(length / tile), 1);
  const result: GroundLayer = { textures, texture, positions: [], uvs: [], light: [], isWater, ...(strength && { strength: [] }) };

  const getUv = (x: number, row: number) => {
    const along = (row / rows) * tiles;
    if (isAlong) return [(x - from) / (to - from), along];

    return [along, laneWidth ? Math.abs(x) / laneWidth : x / tile];
  };

  const createRow = (row: number) =>
    columns.map((x) => {
      const along = (row / rows) * length;

      return {
        position: [x, height ?? getHeight(x, along % length), -along],
        uv: getUv(x, row),
        light: getLight(x, along % length),
        strength: strength?.(x, along % length) ?? 1,
      };
    });
  let next = createRow(0);

  for (let row = 0; row < rows; row++) {
    await takeBreak();
    const current = next;
    next = createRow(row + 1);

    for (let column = 0; column < columns.length - 1; column++) {
      const [a, b] = [current[column]!, current[column + 1]!];
      const [c, d] = [next[column]!, next[column + 1]!];
      const corners = [a, b, d, a, d, c];
      // Nothing to see in most parts of some layers
      if (!isWater && corners.every((corner) => corner.strength <= 0)) continue;

      for (const corner of corners) {
        result.positions.push(...corner.position);
        result.uvs.push(...corner.uv);
        result.light.push(corner.light);
        result.strength?.push(corner.strength);
      }
    }
  }

  return result;
}
