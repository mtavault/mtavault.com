import type { TakeBreak } from './breaks';
import type { Scenery } from './types';

/** Real places and landscapes made of the objects of the game, the first one is shown at first */
export const SCENERIES = [
  { name: 'los-santos', label: 'Los Santos', load: () => import('./los-santos') },
  { name: 'las-venturas', label: 'Las Venturas', load: () => import('./las-venturas') },
  { name: 'desert', label: 'Desert', load: () => import('./desert') },
  { name: 'forest', label: 'Forest', load: () => import('./forest') },
  { name: 'coast', label: 'Coast', load: () => import('./coast') },
] as const satisfies { name: string; label: string; load: () => Promise<{ createScenery: (takeBreak: TakeBreak) => Scenery | Promise<Scenery> }> }[];

export type SceneryName = (typeof SCENERIES)[number]['name'];

/** Only these look right when it has rained, the others are mostly sand and grass */
export const WET_SCENERIES: readonly string[] = ['los-santos', 'las-venturas', 'coast'] satisfies SceneryName[];

export const DEFAULT_SCENERY: SceneryName = 'los-santos';

export async function createScenery(name: SceneryName, takeBreak: TakeBreak): Promise<Scenery> {
  const module = await SCENERIES.find((scenery) => scenery.name === name)!.load();

  return module.createScenery(takeBreak);
}
