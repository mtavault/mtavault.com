import type { AwardLook } from './award';
import type { ThumbnailSource } from './thumbnail';

export type AwardTarget = 'map' | 'user';

/** What is counted, and the numbers the award is given for */
export type AwardRule = { stat: string; goals: number[] };

/** The highest goal that was reached */
export type AutomaticAward = AwardLook & {
  id: string;
  slug: string;
  /** Can have a placeholder for the goal, like the name */
  description: string | null;
  /** What was counted */
  stat: string;
  goal: number;
  /** Null after the last one */
  nextGoal: number | null;
  hasLevels: boolean;
  /** Null if it was reached before there was this award */
  earnedAt: string | null;
};

type AwardedMap = ThumbnailSource & { sfu: string; type: 'map'; name: string };

/** With the maps that reached this goal, empty if the award is for the user */
export type ProfileAward = AutomaticAward & { maps: AwardedMap[] };

/** `unit` comes after the number. `max` is for everything that can't grow any further. The values are the ones of the API. */
export const awardStats: { value: string; target: AwardTarget; label: string; unit: [one: string, many: string]; max?: number }[] = [
  { value: 'mapDownloads', target: 'map', label: 'Downloads', unit: ['download', 'downloads'] },
  { value: 'mapLikes', target: 'map', label: 'Likes from other users', unit: ['like', 'likes'] },
  { value: 'mapViews', target: 'map', label: 'Views', unit: ['view', 'views'] },
  { value: 'mapUpdates', target: 'map', label: 'Updates', unit: ['update', 'updates'] },
  { value: 'mapFeatured', target: 'map', label: 'Being featured', unit: ['time', 'times'], max: 1 },
  { value: 'userUploads', target: 'user', label: 'Uploads of every type', unit: ['upload', 'uploads'] },
  { value: 'userMaps', target: 'user', label: 'Published maps', unit: ['map', 'maps'] },
  { value: 'userCollaborations', target: 'user', label: 'Uploads made with another author', unit: ['upload', 'uploads'] },
  { value: 'userDifficulties', target: 'user', label: 'Different difficulties', unit: ['difficulty', 'difficulties'], max: 6 },
  { value: 'userGamemodes', target: 'user', label: 'Different gamemodes', unit: ['gamemode', 'gamemodes'], max: 5 },
  { value: 'userTypes', target: 'user', label: 'Different types (map, model, resource)', unit: ['type', 'types'], max: 3 },
  { value: 'userDownloads', target: 'user', label: 'Downloads of all uploads', unit: ['download', 'downloads'] },
  { value: 'userLikes', target: 'user', label: 'Likes on all uploads', unit: ['like', 'likes'] },
  { value: 'userCommentLikes', target: 'user', label: 'Likes on comments', unit: ['like', 'likes'] },
  { value: 'userLikedUploads', target: 'user', label: 'Uploads the user likes', unit: ['upload', 'uploads'] },
  { value: 'userYears', target: 'user', label: 'Years as a member', unit: ['year', 'years'] },
];

export const getAwardStat = (value: string) => awardStats.find((stat) => stat.value === value);

/** Stands for the reached number in names and descriptions */
export const GOAL_PLACEHOLDER = '{goal}';

export const formatGoal = (goal: number) => goal.toLocaleString('en-US');

/** "{goal} Downloads" becomes "100 Downloads" */
export const fillGoal = (text: string, goal: number) => text.replaceAll(GOAL_PLACEHOLDER, formatGoal(goal));

/** "{goal} Downloads" becomes "Downloads", for places that are about all goals */
export const removeGoal = (text: string) => text.replaceAll(GOAL_PLACEHOLDER, '').replace(/\s+/g, ' ').trim();

/** Like "3 years" or "1,000 downloads" */
export const formatReached = (goal: number, stat: string) => {
  const [one, many] = getAwardStat(stat)?.unit ?? ['', ''];

  return `${formatGoal(goal)} ${goal === 1 ? one : many}`.trim();
};

/** What was reached, unless the name already says it */
export const getLevelLabel = ({ name, stat, goal, hasLevels }: AutomaticAward) => (hasLevels && !name.includes(GOAL_PLACEHOLDER) ? formatReached(goal, stat) : undefined);

export const formatHolderCount = (count: number, target: AwardTarget | null) => {
  const label = target === 'map' ? 'map' : 'user';

  return `${count.toLocaleString('en-US')} ${count === 1 ? label : `${label}s`}`;
};
