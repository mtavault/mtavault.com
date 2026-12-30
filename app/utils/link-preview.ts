import { formatPeriod, type ResourceAward } from './award';
import { formatCount } from './format';
import { difficultyLabels, gamemodeLabels, scriptTypeLabels } from './resource';

const MAX_AWARDS = 2;

const authorList = new Intl.ListFormat('en-GB');

const joinParts = (parts: (string | undefined | false)[]) => parts.filter(Boolean).join(' • ');

function getDetails(resource: any, modelNames: string[]) {
  const { type, meta } = resource;

  if (type === 'map') {
    const gamemode = gamemodeLabels[resource.gamemode as keyof typeof gamemodeLabels];
    const difficulty = difficultyLabels[resource.difficulty as keyof typeof difficultyLabels];

    return joinParts([gamemode, difficulty, meta?.total_objects && formatCount(meta.total_objects, 'object')]);
  }

  if (type === 'model') {
    const [name, ...others] = modelNames;

    return joinParts([name && `Replaces ${name}${others.length ? ` and ${others.length} more` : ''}`, meta?.triangles && formatCount(meta.triangles, 'triangle')]);
  }

  return scriptTypeLabels[resource.resourceType as keyof typeof scriptTypeLabels];
}

/** New uploads would only show zeros */
const getStats = ({ views, downloads, favCount }: any) =>
  joinParts([views > 0 && formatCount(views, 'view'), downloads > 0 && formatCount(downloads, 'download'), favCount > 0 && formatCount(favCount, 'like')]);

const getAwards = (awards: ResourceAward[] = []) =>
  awards
    .filter(({ place }) => place === 1)
    .slice(0, MAX_AWARDS)
    .map(({ name, period }) => `🏆 ${name}${period ? `, ${formatPeriod(period)}` : ''}`);

const getAuthors = (names: string[]) => names.length > 0 && `by ${authorList.format(names)}`;

/** For links that are shared on Discord and similar apps, which keep the line breaks */
export function getPreviewText(resource: any, authorNames: string[], modelNames: string[]) {
  const facts = [getAuthors(authorNames), getDetails(resource, modelNames), getStats(resource), ...getAwards(resource.awards)];

  return [facts.filter(Boolean).join('\n'), resource.description].filter(Boolean).join('\n\n');
}

/** For the small line above the title, which Discord also shows with a video. The details of a map would make it too long. */
export function getPreviewLine(resource: any, authorNames: string[], modelNames: string[]) {
  const details = resource.type !== 'map' && getDetails(resource, modelNames);

  return joinParts(['mtavault', getAuthors(authorNames), details, getStats(resource), ...getAwards(resource.awards)]);
}
