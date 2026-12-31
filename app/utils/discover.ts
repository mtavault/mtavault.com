import type { VariantType } from './resource';
import type { ThumbnailSource } from './thumbnail';

/** How many cards of a row on the Discover page fit next to each other on a large screen */
export const SHELF_ROW_SIZE = 4;

export type Theme = { tag: string; count: number; cover: ThumbnailSource | null };

/** Ranked by the views of what they released in the last 30 days */
export type TopAuthor = {
  id: string;
  userId: string | null;
  username: string | null;
  avatarUrl: string | null;
  name: string;
  views: number;
  uploads: number;
  /** One of these uploads */
  highlight: ThumbnailSource & { sfu: string; type: VariantType; name: string };
};
