import type { Material, MeshStandardMaterial } from 'three';

/** The blue of the logo, `--color-brand-500` */
export const DEFAULT_PAINT = '#4864fc';

/** The color can be changed later. Vehicles with a livery have none, it would cover their picture. */
export function markAsPaint(material: Material) {
  material.userData.isPaint = true;
}

export const isPaint = (material: Material): material is MeshStandardMaterial => material.userData.isPaint === true;

export function setPaint(materials: Material[], color: string) {
  for (const material of materials) if (isPaint(material)) material.color.set(color);
}
