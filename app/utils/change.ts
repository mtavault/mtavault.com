import { difficultyLabels, gamemodeLabels, scriptTypeLabels } from './resource';

type ChangedField = { field: string; before: string[]; after: string[] };

/** `user` is missing if the account was deleted */
export type UploadChange = {
  id: string;
  action: 'created' | 'edited' | 'approved' | 'versionAdded' | 'versionEdited' | 'versionDeleted';
  version: string | null;
  fields: ChangedField[];
  createdAt: string;
  user: { id: string; username: string; displayName: string; avatarUrl: string | null } | null;
};

export const getChangeTitle = ({ action, version }: UploadChange) =>
  ({
    created: 'uploaded this',
    edited: 'edited the details',
    approved: 'approved the upload',
    versionAdded: `added version ${version}`,
    versionEdited: `edited version ${version}`,
    versionDeleted: `deleted version ${version}`,
  })[action];

const switchLabels: Record<string, string> = { true: 'On', false: 'Off' };

/** The same names as in the form. `values` are the texts for what is saved. */
const changeFields: Record<string, { label: string; values?: Record<string, string> }> = {
  name: { label: 'Name' },
  sfu: { label: 'URL' },
  createdAt: { label: 'Release date' },
  authors: { label: 'Authors' },
  gamemode: { label: 'Gamemode', values: gamemodeLabels },
  difficulty: { label: 'Difficulty', values: difficultyLabels },
  song: { label: 'Music' },
  resourceType: { label: 'Kind', values: scriptTypeLabels },
  variants: { label: 'Replaced models' },
  tags: { label: 'Tags' },
  description: { label: 'Summary' },
  content: { label: 'Description' },
  thumbnail: { label: 'Thumbnail' },
  gallery: { label: 'Gallery' },
  videoID: { label: 'YouTube video' },
  isPrivate: { label: 'Private', values: switchLabels },
  isDownloadable: { label: 'Allow downloads', values: switchLabels },
  hasCommentsEnabled: { label: 'Allow comments', values: switchLabels },
  isFeatured: { label: 'Featured', values: switchLabels },
  repository: { label: 'GitHub repository' },
  latestVersion: { label: 'Latest version' },
  notes: { label: 'What changed' },
};

/** Long texts, only their changed lines are shown */
const TEXT_FIELDS = ['content', 'notes'];

/** Without the lines at the start and the end that are still the same */
const getChangedLines = (before: string[], after: string[]) => {
  let start = 0;
  while (start < Math.min(before.length, after.length) && before[start] === after[start]) start++;

  let end = 0;
  while (end < Math.min(before.length, after.length) - start && before.at(-1 - end) === after.at(-1 - end)) end++;

  const cut = (lines: string[]) => [lines.slice(start, lines.length - end).join('\n')].filter((text) => text.trim());

  return { removed: cut(before), added: cut(after) };
};

const getThumbnailNote = (before: string[], after: string[]) => {
  if (!before.length) return 'Added';

  return after.length ? 'Replaced' : 'Removed';
};

const getGalleryNote = (before: string[], after: string[]) => {
  const added = after.filter((name) => !before.includes(name)).length;
  const removed = before.filter((name) => !after.includes(name)).length;

  return [added && `${added} added`, removed && `${removed} removed`].filter(Boolean).join(', ');
};

const toLines = ([text]: string[]) => text?.split('\n') ?? [];

/** What was taken away and what is new. Images only have a `note`, the old ones don't exist anymore. */
export const describeChange = ({ field, before, after }: ChangedField) => {
  const { label, values } = changeFields[field] ?? { label: field };

  if (field === 'thumbnail') return { label, note: getThumbnailNote(before, after), removed: [], added: [] };

  if (field === 'gallery') return { label, note: getGalleryNote(before, after), removed: [], added: [] };

  if (TEXT_FIELDS.includes(field)) {
    const lines = getChangedLines(toLines(before), toLines(after));

    return { label, note: lines.removed.length || lines.added.length ? undefined : 'Only empty lines', ...lines };
  }

  const getLabel = (value: string) => values?.[value] ?? value;

  return {
    label,
    note: undefined,
    removed: before.filter((value) => !after.includes(value)).map(getLabel),
    added: after.filter((value) => !before.includes(value)).map(getLabel),
  };
};
