import { Vector3, type DataTexture, type Matrix4 } from 'three';
import { isRoadTexture } from '../../map/surfaces';
import { createTextureLoader, type Transparency } from '../build';
import type { DffGeometry, DffModel } from '../dff';
import { parseModelFile } from '../parser';
import type { TakeBreak } from './breaks';
import type { GroundLayer, Scenery, SceneryObject } from './types';

/** Everything with the same texture, drawn at once */
export type SceneryPart = {
  positions: number[];
  uvs: number[];
  /** Baked light, from 0 to 1 */
  dayLight: number[];
  nightLight: number[];
  /** From 0 (invisible) to 1 */
  strength: number[];
  /** 0 is always visible, -1 only during the day and 1 only at night */
  period: number[];
  map: DataTexture;
  transparency: Transparency;
  isGround?: boolean;
  isWater?: boolean;
  /** Reflects something when it is wet */
  isRoad: boolean;
  /** Needs a finer surface */
  isStretched?: boolean;
};

/** Without its own light for the night, compared to the day */
const NIGHT_BRIGHTNESS = 0.35;

const PERIODS = { day: -1, night: 1 };

export async function loadParts({ objects, ground, stretchedRoads = [], length, maxSide }: Scenery, filesUrl: string, takeBreak: TakeBreak): Promise<SceneryPart[]> {
  const read = async (name: string) => {
    const response = await fetch(`${filesUrl}/${name}`);
    if (!response.ok) throw new Error(`${name} is missing`);

    const file = await response.arrayBuffer();
    // Only the download starts right away
    await takeBreak();

    return file;
  };
  const textureNames = [...new Set([...objects, ...ground].map(({ textures }) => textures))];

  const [models, images] = await Promise.all([
    Promise.all(objects.map(async ({ model }) => parseModelFile('dff', await read(`${model}.dff`)))),
    Promise.all(textureNames.map(async (name) => [name, await parseModelFile('txd', await read(`${name}.txd`))] as const)),
  ]);
  const loaders = new Map(images.map(([name, textures]) => [name, createTextureLoader(textures)]));

  const isHidden = (corners: Vector3[]) => corners.every(({ z }) => z > 0) || corners.every(({ z }) => z < -length) || corners.every(({ x }) => x > maxSide) || corners.every(({ x }) => x < -maxSide);

  return [...(await createGroundParts(ground, loaders, takeBreak)), ...(await createObjectParts(objects, models, loaders, stretchedRoads, isHidden, takeBreak))];
}

type IsHidden = (corners: Vector3[]) => boolean;
type Loaders = Map<string, ReturnType<typeof createTextureLoader>>;

async function createGroundParts(ground: GroundLayer[], loaders: Loaders, takeBreak: TakeBreak) {
  const parts: SceneryPart[] = [];

  for (const { textures, texture, positions, uvs, light, strength, isWater } of ground) {
    await takeBreak();
    const loaded = loaders.get(textures)!({ name: texture, wrapU: 1, wrapV: 1 });
    if (!loaded) throw new Error(`The texture ${texture} is missing`);

    const dayLight = light.flatMap((value) => [value, value, value]);

    parts.push({
      positions,
      uvs,
      dayLight,
      nightLight: dayLight.map((value) => value * NIGHT_BRIGHTNESS),
      strength: strength ?? light.map(() => 1),
      period: light.map(() => 0),
      map: loaded.map,
      transparency: strength ? 'soft' : 'none',
      isGround: true,
      isWater,
      isRoad: !isWater && isRoadTexture(texture.toLowerCase()),
    });
  }

  return parts;
}

async function createObjectParts(objects: SceneryObject[], models: DffModel[], loaders: Loaders, stretchedRoads: string[], isHidden: IsHidden, takeBreak: TakeBreak) {
  const parts = new Map<DataTexture, SceneryPart>();

  for (const [index, { textures, places, shownAt }] of objects.entries()) {
    for (const geometry of models[index]!.geometries) {
      await takeBreak();
      const materials = geometry.materials.map(({ texture }) => {
        const loaded = texture && loaders.get(textures)!(texture);
        if (!loaded) return;

        const { map, transparency } = loaded;
        const name = texture.name.toLowerCase();
        if (!parts.has(map)) {
          parts.set(map, {
            positions: [],
            uvs: [],
            dayLight: [],
            nightLight: [],
            strength: [],
            period: [],
            map,
            transparency,
            isRoad: isRoadTexture(name),
            isStretched: stretchedRoads.includes(name),
          });
        }

        return parts.get(map);
      });

      const lights = getLights(geometry);

      for (const place of places) {
        await takeBreak();
        addGeometry(geometry, place, materials, lights, shownAt ? PERIODS[shownAt] : 0, isHidden);
      }
    }
  }

  return [...parts.values()].filter(({ positions }) => positions.length);
}

type Lights = ReturnType<typeof getLights>;

function getLights({ positions, colors, nightColors }: DffGeometry) {
  const count = positions.length / 3;
  const day = toLight(colors, count);

  return { day, night: nightColors ? toLight(nightColors, count) : day.map((value) => value * NIGHT_BRIGHTNESS) };
}

function addGeometry(geometry: DffGeometry, place: Matrix4, materials: (SceneryPart | undefined)[], lights: Lights, period: number, isHidden: IsHidden) {
  const { positions, triangles, triangleMaterials, uvs } = geometry;
  const points = Array.from({ length: positions.length / 3 }, (_, index) => new Vector3().fromArray(positions, index * 3).applyMatrix4(place));

  triangleMaterials.forEach((material, index) => {
    const part = materials[material];
    const corners = triangles.subarray(index * 3, index * 3 + 3);
    if (!part || isHidden(Array.from(corners, (corner) => points[corner]!))) return;

    for (const corner of corners) {
      const { x, y, z } = points[corner]!;
      const first = corner * 3;

      part.positions.push(x, y, z);
      part.uvs.push(uvs?.[corner * 2] ?? 0, uvs?.[corner * 2 + 1] ?? 0);
      part.dayLight.push(lights.day[first]!, lights.day[first + 1]!, lights.day[first + 2]!);
      part.nightLight.push(lights.night[first]!, lights.night[first + 1]!, lights.night[first + 2]!);
      part.strength.push(1);
      part.period.push(period);
    }
  });
}

function toLight(colors: Uint8Array | undefined, count: number) {
  if (!colors) return new Array<number>(count * 3).fill(1);

  return Array.from({ length: count * 3 }, (_, index) => colors[Math.floor(index / 3) * 4 + (index % 3)]! / 255);
}
