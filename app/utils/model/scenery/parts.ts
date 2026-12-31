import { Vector3, type DataTexture, type Matrix4 } from 'three';
import { createTextureLoader, type Transparency } from '../build';
import type { DffGeometry, DffModel } from '../dff';
import { parseModelFile } from '../parser';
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
};

/** Without its own light for the night, compared to the day */
const NIGHT_BRIGHTNESS = 0.35;

const PERIODS = { day: -1, night: 1 };

export async function loadParts({ objects, ground, length, maxSide }: Scenery, filesUrl: string): Promise<SceneryPart[]> {
  const read = async (name: string) => {
    const response = await fetch(`${filesUrl}/${name}`);
    if (!response.ok) throw new Error(`${name} is missing`);

    return response.arrayBuffer();
  };
  const textureNames = [...new Set([...objects, ...ground].map(({ textures }) => textures))];

  const [models, images] = await Promise.all([
    Promise.all(objects.map(async ({ model }) => parseModelFile('dff', await read(`${model}.dff`)))),
    Promise.all(textureNames.map(async (name) => [name, await parseModelFile('txd', await read(`${name}.txd`))] as const)),
  ]);
  const loaders = new Map(images.map(([name, textures]) => [name, createTextureLoader(textures)]));

  const isHidden = (corners: Vector3[]) => corners.every(({ z }) => z > 0) || corners.every(({ z }) => z < -length) || corners.every(({ x }) => x > maxSide) || corners.every(({ x }) => x < -maxSide);

  return [...createGroundParts(ground, loaders), ...createObjectParts(objects, models, loaders, isHidden)];
}

type Loaders = Map<string, ReturnType<typeof createTextureLoader>>;

function createGroundParts(ground: GroundLayer[], loaders: Loaders) {
  return ground.map(({ textures, texture, positions, uvs, light, strength, isWater }): SceneryPart => {
    const loaded = loaders.get(textures)!({ name: texture, wrapU: 1, wrapV: 1 });
    if (!loaded) throw new Error(`The texture ${texture} is missing`);

    const dayLight = light.flatMap((value) => [value, value, value]);

    return {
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
    };
  });
}

function createObjectParts(objects: SceneryObject[], models: DffModel[], loaders: Loaders, isHidden: (corners: Vector3[]) => boolean) {
  const parts = new Map<DataTexture, SceneryPart>();

  objects.forEach(({ textures, places, shownAt }, index) => {
    for (const geometry of models[index]!.geometries) {
      const materials = geometry.materials.map(({ texture }) => {
        const loaded = texture && loaders.get(textures)!(texture);
        if (!loaded) return;

        const { map, transparency } = loaded;
        if (!parts.has(map)) parts.set(map, { positions: [], uvs: [], dayLight: [], nightLight: [], strength: [], period: [], map, transparency });

        return parts.get(map);
      });

      for (const place of places) addGeometry(geometry, place, materials, shownAt ? PERIODS[shownAt] : 0, isHidden);
    }
  });

  return [...parts.values()].filter(({ positions }) => positions.length);
}

function addGeometry(geometry: DffGeometry, place: Matrix4, materials: (SceneryPart | undefined)[], period: number, isHidden: (corners: Vector3[]) => boolean) {
  const { positions, triangles, triangleMaterials, uvs, colors } = geometry;
  const points = Array.from({ length: positions.length / 3 }, (_, index) => new Vector3().fromArray(positions, index * 3).applyMatrix4(place));
  const dayLight = toLight(colors, points.length);
  const nightLight = geometry.nightColors ? toLight(geometry.nightColors, points.length) : dayLight.map((value) => value * NIGHT_BRIGHTNESS);

  triangleMaterials.forEach((material, index) => {
    const part = materials[material];
    const corners = triangles.subarray(index * 3, index * 3 + 3);
    if (!part || isHidden(Array.from(corners, (corner) => points[corner]!))) return;

    for (const corner of corners) {
      part.positions.push(...points[corner]!.toArray());
      part.uvs.push(uvs?.[corner * 2] ?? 0, uvs?.[corner * 2 + 1] ?? 0);
      part.dayLight.push(...dayLight.slice(corner * 3, corner * 3 + 3));
      part.nightLight.push(...nightLight.slice(corner * 3, corner * 3 + 3));
      part.strength.push(1);
      part.period.push(period);
    }
  });
}

function toLight(colors: Uint8Array | undefined, count: number) {
  if (!colors) return new Array<number>(count * 3).fill(1);

  return Array.from({ length: count * 3 }, (_, index) => colors[Math.floor(index / 3) * 4 + (index % 3)]! / 255);
}
