import type { ThumbnailSource } from './thumbnail';
import type { VariantType } from './resource';

export const MAX_COLLECTION_ITEMS = 100;

/** What the cards show */
export type CollectionPreview = { slug: string; title: string; description: string | null; count: number; covers: ThumbnailSource[] };

export type CollectionDetails = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  isPublished: boolean;
  canManage: boolean;
  curator: { id: string; username: string; displayName: string } | null;
  items: { note: string | null; resource: any }[];
};

export type AdminCollection = { id: string; slug: string; title: string; isPublished: boolean; count: number; updatedAt: string };

export type CollectionUpload = { id: string; sfu: string; type: VariantType; name: string; thumbnail?: string | null; authors: { name: string }[] };

/** Hidden uploads stay in the collection, but visitors don't see them */
export type EditableItem = { note: string; isHidden: boolean; resource: CollectionUpload };

export type EditableCollection = { id: string; slug: string; title: string; description: string | null; isPublished: boolean; items: (Omit<EditableItem, 'note'> & { note: string | null })[] };

export const formatItemCount = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'pick' : 'picks'}`;
