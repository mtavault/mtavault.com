import type { VariantType } from './resource';

export const MAX_COMMENT_LENGTH = 1000;

export type CommentUser = { id: string; username: string; displayName?: string | null; avatarUrl: string | null };

export type Comment = {
  id: string;
  text: string;
  /** Usernames in the text that belong to a user */
  mentions: string[];
  createdAt: string;
  editedAt?: string | null;
  likes: number;
  isLiked: boolean;
  replyCount: number;
  /** Missing if the account was deleted */
  user: CommentUser | null;
  /** Made the map, model or resource */
  isAuthor: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

/** For lists with the comments of different uploads */
export type CommentPreview = Pick<Comment, 'id' | 'text' | 'mentions' | 'createdAt' | 'user'> & {
  isReply?: boolean;
  resource: { id: string; name: string; type: VariantType; sfu: string } | null;
};

export type CommentPage = { data: Comment[]; hasMore: boolean };

/** Same rules as in the API: a name can contain dots, and an email address is not a mention */
const MENTION = /(?<![\w.@])@([\w.]{2,32})(?![\w.])/g;

/** Splits the text into parts, the ones with a username are links to the profile */
export const splitMentions = (text: string, mentions: string[]) => {
  const parts: { text: string; username?: string }[] = [];
  let end = 0;

  for (const match of text.matchAll(MENTION)) {
    const typed = match[1]!;
    const username = [typed, typed.replace(/\.+$/, '')].find((name) => mentions.includes(name));
    if (!username) continue;

    if (match.index > end) parts.push({ text: text.slice(end, match.index) });
    parts.push({ text: `@${username}`, username });
    end = match.index + 1 + username.length;
  }

  if (end < text.length) parts.push({ text: text.slice(end) });

  return parts;
};
