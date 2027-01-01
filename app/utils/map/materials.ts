import { AdditiveBlending, DoubleSide, FrontSide, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace, type Material } from 'three';
import type { createTextureLoader } from '../model/build';
import type { DffGeometry, DffMaterial } from '../model/dff';
import { fadeInFog } from './fog';
import type { SceneModel } from './types';

/** Some trees are exported with slightly less than 255, and many maps use 254. Nobody can see that, but something see-through doesn't hide what is behind it. */
const SOLID_ALPHA = 240;

export const isSolid = (opacity: number) => opacity * 255 >= SOLID_ALPHA;

type MaterialOptions = { model: SceneModel; geometry: DffGeometry; isBaked: boolean; opacity: number; getTexture: ReturnType<typeof createTextureLoader> };

/** The baked light of a model already contains the sun, everything else needs real light */
export function createMapMaterial({ color, texture }: DffMaterial, { model, geometry, isBaked, opacity, getTexture }: MaterialOptions): Material {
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

  if (model.isAdditive) {
    material.blending = AdditiveBlending;
    fadeInFog(material);
  }
  // Some rocks have this too, but everything behind them would be drawn on top
  if (model.hasNoDepth && loaded?.transparency === 'cutout') material.depthWrite = false;

  return material;
}
