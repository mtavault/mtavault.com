export const gamemode = {
  dm: 'Deathmatch',
  dd: 'Destruction Derby',
  race: 'Race',
  shooter: 'Shooter',
  ctf: 'Capture The Flag',
};

export const difficulty = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
  lunatic: 'Lunatic',
  impossible: 'Impossible',
};

/** Also used in texts, like "your map" */
export type VariantType = 'map' | 'resource' | 'model';

export const typeIcons: Record<VariantType, string> = { map: 'fas:map', resource: 'fas:code', model: 'fas:cube' };

export const typeLabels: Record<VariantType, string> = { map: 'Map', resource: 'Resource', model: 'Model' };

/** First part of the address of their pages */
export const typePaths: Record<VariantType, string> = { map: 'maps', resource: 'resources', model: 'models' };

/** How many cards of a row on the Discover page fit next to each other on a large screen */
export const SHELF_ROW_SIZE = 4;

export const scriptTypes = {
  gamemode: 'Gamemode',
  tool: 'Tool',
  misc: 'Other',
};

export const resourceTypes = {
  map: 'Maps',
  resource: 'Resources',
  model: 'Models',
};

/** Text and dot colors, from easy to hard */
export const difficultyColors = {
  beginner: { text: 'text-emerald-300', dot: 'bg-emerald-400' },
  intermediate: { text: 'text-sky-300', dot: 'bg-sky-400' },
  advanced: { text: 'text-amber-300', dot: 'bg-amber-400' },
  expert: { text: 'text-orange-300', dot: 'bg-orange-400' },
  lunatic: { text: 'text-red-300', dot: 'bg-red-400' },
  impossible: { text: 'text-fuchsia-300', dot: 'bg-fuchsia-400' },
};
