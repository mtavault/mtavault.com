import type { ThumbnailSource } from './thumbnail';

export const gamemodeLabels = {
  dm: 'Deathmatch',
  dd: 'Destruction Derby',
  race: 'Race',
  shooter: 'Shooter',
  ctf: 'Capture The Flag',
};

export const difficultyLabels = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
  lunatic: 'Lunatic',
  impossible: 'Impossible',
};

/** Also used in texts, like "your map" */
export type VariantType = 'map' | 'resource' | 'model';

/** What the pickers of the team show */
export type UploadSummary = ThumbnailSource & { sfu: string; type: VariantType; name: string; authors: { name: string }[] };

export const typeIcons: Record<VariantType, string> = { map: 'fas:map', resource: 'fas:code', model: 'fas:cube' };

export const typeLabels: Record<VariantType, string> = { map: 'Map', resource: 'Resource', model: 'Model' };

/** First part of the address of their pages */
export const typePaths: Record<VariantType, string> = { map: 'maps', resource: 'resources', model: 'models' };

export const scriptTypeLabels = {
  gamemode: 'Gamemode',
  tool: 'Tool',
  misc: 'Other',
};

export const typePlurals = {
  map: 'Maps',
  model: 'Models',
  resource: 'Resources',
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

/** Like "Deathmatch, Advanced", empty while nothing is selected */
export function getCategoryText({ gamemode, difficulty, resourceType }: { gamemode?: string; difficulty?: string; resourceType?: string }) {
  const labels = [
    gamemodeLabels[gamemode as keyof typeof gamemodeLabels],
    difficultyLabels[difficulty as keyof typeof difficultyLabels],
    scriptTypeLabels[resourceType as keyof typeof scriptTypeLabels],
  ];

  return labels.filter(Boolean).join(', ');
}
