import type { AwardRule, AwardTarget } from './automatic-award';
import type { UploadSummary } from './resource';
import type { ThumbnailSource } from './thumbnail';

export type AwardInterval = 'month' | 'year' | 'once';

/** What a badge needs */
export type AwardLook = { name: string; icon: string | null; color: string | null };

/** On the page of a map */
export type ResourceAward = AwardLook & { slug: string; period: string | null; place: number };

/** `place` is 1 for the winner, runners-up have 2 or 3 */
export type AwardWinner = { period: string | null; place: number; resource: ThumbnailSource & { sfu: string; type: 'map'; name: string; difficulty?: string; authors: any[] } };

/** On the profile of its author */
export type UserAward = ResourceAward & { resource: ThumbnailSource & { sfu: string; type: 'map'; name: string } };

/** Given to the user directly, not for one of the maps */
export type GivenAward = AwardLook & { slug: string; description: string | null; givenAt: string };

export type AwardedUser = { userId: string; username: string; name: string; avatarUrl: string | null };

/** When searching for someone to give an award to */
export type FoundUser = AwardedUser & { authors: string[] };

export type AwardFinal = AwardLook & { slug: string };

export type AwardDetails = AwardLook & {
  id: string;
  slug: string;
  description: string | null;
  interval: AwardInterval;
  canManage: boolean;
  /** Award its winners are picked from */
  source: { slug: string; name: string } | null;
  winners: AwardWinner[];
  /** Only for awards that go to users */
  users: AwardedUser[];
  /** Awards that pick from the winners of this one */
  finals: (AwardFinal & { winners: AwardWinner[] })[];
};

/** The latest month or year of all awards, on the Discover page. Without the runners-up. */
export type LatestAward = AwardLook & { slug: string; period: string; winners: AwardWinner[] };

export type AdminAward = AwardLook & {
  id: string;
  slug: string;
  description: string | null;
  interval: AwardInterval;
  sourceId: string | null;
  /** Who can be picked, not used for automatic ones */
  target: AwardTarget;
  rule: AwardRule | null;
  /** How long the community votes on the winners, null if the team picks them */
  votingDays: number | null;
  /** Day of the next year on which the vote on a year opens, like "01-15" */
  votingStart: string | null;
  /** Where the votes are posted, null if they are only on the website */
  discordChannelId: string | null;
  winCount: number;
  hasWinners: boolean;
};

/** Hidden maps keep their award, but visitors don't see them */
export type AdminAwardWin = { id: string; period: string | null; place: number; isHidden: boolean; resource: UploadSummary };

export type AdminUserWin = AwardedUser & { winId: string };

export type EditableAward = AwardLook & { id: string; slug: string; interval: AwardInterval; target: AwardTarget; wins: AdminAwardWin[]; users: AdminUserWin[]; candidates: AdminAwardWin[] | null };

export const awardIntervals: { value: AwardInterval; label: string; description: string }[] = [
  { value: 'month', label: 'Every month', description: 'Such as Map of the Month' },
  { value: 'year', label: 'Every year', description: 'Such as Map of the Year' },
  { value: 'once', label: 'Anytime', description: 'Without a date, such as Staff Pick' },
];

export const awardIcons = [
  'fas:trophy',
  'fas:crown',
  'fas:medal',
  'fas:award',
  'fas:ranking-star',
  'fas:star',
  'fas:gem',
  'fas:fire',
  'fas:bolt',
  'fas:heart',
  'fas:thumbs-up',
  'fas:certificate',
  'fas:flag-checkered',
  'fas:gift',
  'fas:download',
  'fas:eye',
  'fas:arrow-trend-up',
  'fas:map',
  'fas:cloud-arrow-up',
  'fas:shapes',
  'fas:stairs',
  'fas:toolbox',
  'fas:user-group',
  'fas:comment',
  'fas:bookmark',
  'fas:hourglass',
];

/** The same everywhere, winners of today can be added right away */
export const getCurrentPeriod = (interval: 'month' | 'year') => new Date().toISOString().slice(0, interval === 'month' ? 7 : 4);

export const getPeriodYear = (period: string | null) => period?.slice(0, 4) ?? '';

export const getMonthName = (month: number) => new Date(Date.UTC(2000, month - 1)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });

/** "01-15" becomes "January 15" */
export const formatDay = (day: string) => {
  const [month, date] = day.split('-').map(Number) as [number, number];

  return `${getMonthName(month)} ${date}`;
};

const isYear = (period: string | null) => period?.length === 4;

/** "2026-03" becomes "March 2026", a year stays the same */
export const formatPeriod = (period: string) => {
  const [year, month] = period.split('-');

  return month ? `${getMonthName(Number(month))} ${year}` : period;
};

export const placeLabels: Record<number, string> = { 1: '1st', 2: '2nd', 3: '3rd' };

/** Silver and bronze, winners have the color of the award */
export const placeColors: Record<number, string> = { 2: '#b8c4d6', 3: '#cd8b5c' };

const GOLD = '#ffc864';

/** For places without an award next to them */
export const getPlaceColor = (place: number) => placeColors[place] ?? GOLD;

/** Dark text is easier to read on it than white. The default color is not. */
export const isBrightColor = (color: string | null) => {
  if (!color) return false;

  const [red, green, blue] = [1, 3, 5].map((start) => (parseInt(color.slice(start, start + 2), 16) / 255) ** 2.2) as [number, number, number];

  // Relative luminance, both have the same contrast at 0.18
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.18;
};

export const isWinner = ({ place }: { place: number }) => place === 1;

/** Everything a user got from the same award. Wins come before other places, and the best of a year before those of a month. */
export const groupAwards = (awards: UserAward[]) => {
  const groups = [...new Set(awards.map((award) => award.slug))].map((slug) => {
    const entries = awards.filter((award) => award.slug === slug);

    return { award: entries[0]!, entries, bestPlace: Math.min(...entries.map((entry) => entry.place)), winCount: entries.filter(isWinner).length };
  });

  return groups.sort((a, b) => a.bestPlace - b.bestPlace || Number(isYear(b.award.period)) - Number(isYear(a.award.period)));
};

/** The latest first, with everyone who won at the same time. Without a date, every winner is on its own. */
export const getPodiums = (placed: AwardWinner[]) => {
  const periods = [...new Set(placed.map((entry) => entry.period))].sort().reverse();

  return periods.flatMap((period) => {
    const samePeriod = placed.filter((entry) => entry.period === period);
    if (!period) return samePeriod.map((winner) => ({ period, winners: [winner], runnersUp: [] }));

    return [{ period, winners: samePeriod.filter(isWinner), runnersUp: samePeriod.filter((entry) => !isWinner(entry)) }];
  });
};

/** Winners of a month are on the page of its year */
export const getAwardLink = ({ slug, period }: { slug: string; period: string | null }) => ({ path: `/awards/${slug}`, query: period?.includes('-') ? { year: getPeriodYear(period) } : {} });

export const formatWinCount = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'winner' : 'winners'}`;
