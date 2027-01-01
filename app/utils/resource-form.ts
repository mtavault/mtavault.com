import type { FormError } from '@nuxt/ui';
import type { UploadAuthor } from '~/composables/useResourceUpload';
import type { VariantType } from './resource';
import { getYoutubeId } from './youtube';

export const MAX_NAME_LENGTH = 100;
export const MAX_SUMMARY_LENGTH = 200;
export const MAX_CONTENT_LENGTH = 10_000;
export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;
export const MAX_SONG_TEXT_LENGTH = 150;
export const MAX_URL_LENGTH = 80;
/** The API checks this too */
export const MAX_GALLERY_IMAGES = 12;

/** Details that were only detected automatically are not confirmed */
export type SongForm = { title: string; artist: string; isConfirmed: boolean };

export const toSongForm = (song?: { title: string; artist: string | null; isConfirmed?: boolean } | null): SongForm => ({
  title: song?.title ?? '',
  artist: song?.artist ?? '',
  // Without a song there is nothing to confirm
  isConfirmed: song ? (song.isConfirmed ?? false) : true,
});

/** Everything an author can change, used to create and to edit */
export type ResourceForm = {
  name: string;
  /** Last part of the address, only admins can change it */
  sfu?: string;
  /** Like 2024-12-31, only admins can change it */
  createdAt?: string;
  /** Only admins can change it */
  isFeatured?: boolean;
  description: string;
  content: string;
  /** A link or the id of the video */
  video: string;
  /** File name of an uploaded image */
  thumbnail: string | null;
  /** File names of uploaded images in the order they are shown */
  gallery: string[];
  /** Only for maps */
  gamemode?: string;
  difficulty?: string;
  song?: SongForm;
  /** Only for resources */
  resourceType?: string;
  /** Only for models, every file with the id of the model it replaces */
  variants?: { path: string; objectId?: number | null }[];
  tags: string[];
  isDownloadable: boolean;
  isPrivate: boolean;
  hasCommentsEnabled: boolean;
};

/** All dates on the site are shown in UTC */
export const toDay = (date: string | Date) => new Date(date).toISOString().slice(0, 10);

export const isValidReleaseDate = (day?: string) => !!day && day <= toDay(new Date());

/** The API checks this too */
export const isValidUrlName = (value?: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value ?? '');

/** The API checks this too */
export const isValidTag = (name: string) => name.length <= MAX_TAG_LENGTH && /^[\p{L}\p{N}][\p{L}\p{N} &'.+-]*$/u.test(name);

/** "Old School", "oldschool" and "Old-School" are meant to be the same tag */
export const getTagKey = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Authors without an id don't exist yet and are created by the API */
export const getAuthorBody = (authors: UploadAuthor[]) => ({
  authorIds: authors.flatMap((author) => author.id ?? []),
  newAuthors: authors.filter((author) => !author.id).map((author) => author.name),
});

/** Fields with several parts have a dot in their names, like "variants.0.objectId" */
export const getFieldName = (name = '') => name.split('.')[0]!;

const requiredFields: Record<VariantType, { name: 'gamemode' | 'difficulty' | 'resourceType'; message: string }[]> = {
  map: [
    { name: 'gamemode', message: 'Select a gamemode' },
    { name: 'difficulty', message: 'Select a difficulty' },
  ],
  resource: [{ name: 'resourceType', message: 'Select what it is' }],
  model: [],
};

export function validateResourceForm(form: ResourceForm, type: VariantType) {
  const errors: FormError[] = requiredFields[type].filter(({ name }) => !form[name]);

  for (const [index, { objectId }] of (form.variants ?? []).entries()) {
    if (!objectId) errors.push({ name: `variants.${index}.objectId`, message: 'Enter the id of the model it replaces' });
  }

  if (form.song?.artist.trim() && !form.song.title.trim()) errors.push({ name: 'song.title', message: 'Enter the title of the song' });
  if (!form.name.trim()) errors.push({ name: 'name', message: `Your ${type} needs a name` });
  if (form.video.trim() && !getYoutubeId(form.video)) errors.push({ name: 'video', message: 'This is not a YouTube link' });
  if (form.content.length > MAX_CONTENT_LENGTH) errors.push({ name: 'content', message: `The description must not exceed ${MAX_CONTENT_LENGTH} characters` });
  if (form.tags.length > MAX_TAGS) errors.push({ name: 'tags', message: `You can select up to ${MAX_TAGS} tags` });

  return errors;
}

/** What the 3D view for photos shows, and where the API has it */
export type PhotoSource = { type: 'model' | 'map'; url: string };
