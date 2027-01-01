import type { Report } from '~/composables/useReports';
import type { VariantType } from './resource';

/** Why an upload is deleted */
export type RemovalForm = { reason?: string; note: string };

type RemovalUser = { username: string; displayName: string; avatarUrl: string | null };

export type Removal = {
  id: string;
  type: VariantType;
  name: string;
  authors: string[];
  /** Missing if it was rejected during the review */
  wasPublished: boolean;
  uploadedAt: string;
  reason: string;
  note: string | null;
  removedAt: string;
  /** Missing on older uploads, or if the account was deleted */
  uploader: RemovalUser | null;
  removedBy: RemovalUser | null;
  /** If the same files are refused */
  isBlocked: boolean;
  reports: Report[];
};

export const removalReasons: Record<string, { label: string; icon: string; hint: string }> = {
  copyright: { label: 'Copyright', icon: 'fas:copyright', hint: 'The same files cannot be uploaded again. Similar maps are pointed out during the review.' },
  rules: { label: 'Against the rules', icon: 'fas:ban', hint: 'Violates the upload rules in another way.' },
  malicious: { label: 'Malicious', icon: 'fas:bug', hint: 'Contains a backdoor or harms servers or players.' },
  other: { label: 'Other', icon: 'fas:circle-question', hint: 'For example a duplicate, or at the request of its author.' },
};

/** The API checks this too */
export const MAX_REMOVAL_NOTE_LENGTH = 1000;
