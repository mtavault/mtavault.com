import { AdditiveBlending, DoubleSide, FrontSide, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace, type Material } from 'three';
import type { createTextureLoader } from '../model/build';
import type { DffGeometry, DffMaterial } from '../model/dff';
import { fadeInFog } from './fog';
import { isSolid } from './opacity';
import { isRoadTexture } from './surfaces';
import type { SceneModel } from './types';

/** What can't be seen must not hide what is behind it */
const MIN_ALPHA = 0.02;

type MaterialOptions = {
  model: SceneModel;
  geometry: DffGeometry;
  isBaked: boolean;
  /** Has vertices that are see-through */
  isFading: boolean;
  opacity: number;
  getTexture: ReturnType<typeof createTextureLoader>;
};

/** The baked light of a model already contains the sun, everything else needs real light */
export function createMapMaterial({ color, texture }: DffMaterial, { model, geometry, isBaked, isFading, opacity, getTexture }: MaterialOptions): Material {
  const loaded = texture && getTexture(texture);
  const [red, green, blue, alpha] = color;
  const material = isBaked ? new MeshBasicMaterial({ vertexColors: true }) : new MeshLambertMaterial();
  material.side = model.isDoubleSided ? DoubleSide : FrontSide;

  if (geometry.usesMaterialColor) material.color.setRGB(red / 255, green / 255, blue / 255, SRGBColorSpace);
  if (loaded) material.map = loaded.map;
  if (loaded?.transparency === 'cutout') material.alphaTest = 0.5;

  const isSeeThrough = !isSolid(alpha / 255) || !isSolid(opacity);

  if (loaded?.transparency === 'soft' || isSeeThrough || model.isAdditive) {
    material.transparent = true;
    material.opacity = (alpha / 255) * opacity;
    material.depthWrite = false;
  }

  // Like beams of light, or ground with a soft edge. The game also lets it hide what is behind it.
  if (isFading && !material.transparent) {
    material.transparent = true;
    material.alphaTest = MIN_ALPHA;
    material.depthWrite = !model.hasNoDepth;
  }

  if (model.isAdditive) {
    material.blending = AdditiveBlending;
    fadeInFog(material);
  }
  // Some rocks have this too, but everything behind them would be drawn on top
  if (model.hasNoDepth && loaded?.transparency === 'cutout') material.depthWrite = false;

  // Leaves and fences are never roads
  material.userData.isRoad = loaded?.transparency !== 'cutout' && isRoadTexture(texture?.name);

  return material;
}

/** Which materials are see-through at some of their vertices. The others of the same model stay solid. */
export function findFadingMaterials({ triangles, triangleMaterials }: DffGeometry, light: Float32Array) {
  const fading = new Set<number>();
  for (const [index, vertex] of triangles.entries()) {
    if (!isSolid(light[vertex * 4 + 3]!)) fading.add(triangleMaterials[Math.floor(index / 3)]!);
  }

  return fading;
}
