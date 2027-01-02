import { formatPeriod } from './award';
import { removalReasons } from './removal';
import { sanctionLevels, sanctionReasons, type SanctionLevel } from './sanction';

/** `target` and `detail` are the names they had at that time */
export type AdminLogEntry = {
  id: string;
  action: string;
  target: string | null;
  detail: string | null;
  createdAt: string;
  /** Missing if the account was deleted */
  user: { username: string; name: string; avatarUrl: string | null } | null;
};

/** The first part of every action */
export const logAreas: Record<string, { label: string; icon: string }> = {
  upload: { label: 'Uploads', icon: 'fas:cloud-arrow-up' },
  comment: { label: 'Comments', icon: 'fas:comments' },
  author: { label: 'Authors', icon: 'fas:user-pen' },
  tag: { label: 'Tags', icon: 'fas:tags' },
  award: { label: 'Awards', icon: 'fas:award' },
  user: { label: 'Users', icon: 'fas:users' },
  role: { label: 'Roles', icon: 'fas:user-shield' },
  abuse: { label: 'Abuse', icon: 'fas:ban' },
  settings: { label: 'Settings', icon: 'fas:gear' },
};

/** The same names as on the settings page */
const settingLabels: Record<string, string> = {
  isAnnounced: 'Display an announcement',
  announcement: 'Announcement text',
  announcementUrl: 'Announcement link',
  uploadChannelId: 'Uploads channel',
  requestChannelId: 'Author requests channel',
  reportChannelId: 'Reports channel',
  changeChannelId: 'Changes channel',
  releaseChannelId: 'New releases channel',
  isAutoPublished: 'Publish safe uploads without review',
  isUploadPaused: 'Pause uploads',
  uploadPauseMessage: 'Upload pause message',
};

const listSettings = (keys: string) =>
  keys
    .split(',')
    .map((key) => settingLabels[key] ?? key)
    .join(', ');

/** What stands after the name of the admin */
const texts: Record<string, (target: string, detail: string) => string> = {
  'upload.approved': (upload) => `approved the upload ${upload}`,
  'upload.rejected': (upload, reason) => withReason(`rejected the upload ${upload}`, reason),
  'upload.deleted': (upload, reason) => withReason(`deleted the upload ${upload}`, reason),
  'upload.unblocked': (upload) => `allowed the removed upload ${upload} again`,
  'upload.reportResolved': (upload) => `resolved the reports on ${upload}`,
  'upload.reportDismissed': (upload) => `dismissed the reports on ${upload}`,

  'comment.deleted': (user, upload) => `deleted a comment by ${user} on ${upload}`,
  'comment.reportDismissed': (user, upload) => `dismissed the reports on a comment by ${user} on ${upload}`,

  'author.deleted': (author) => `deleted the author ${author}`,
  'author.unlinked': (author, user) => `unlinked the author ${author} from ${user}`,
  'author.requestApproved': (author, user) => `approved the request of ${user} for the author ${author}`,
  'author.requestRejected': (author, user) => `rejected the request of ${user} for the author ${author}`,

  'tag.edited': (tag) => `edited the tag ${tag}`,
  'tag.merged': (tag, into) => `merged the tag ${tag} into ${into}`,
  'tag.deleted': (tag) => `deleted the tag ${tag}`,

  'award.created': (award) => `created the award ${award}`,
  'award.edited': (award) => `edited the award ${award}`,
  'award.deleted': (award) => `deleted the award ${award}`,
  'award.winnerAdded': (winner, award) => `added ${winner} to the winners of ${award}`,
  'award.winnerRemoved': (winner, award) => `removed ${winner} from the winners of ${award}`,
  'award.revoked': (winner, award) => `revoked the award ${award} of ${winner}`,
  'award.voteStarted': (award) => `started the vote for ${award}`,
  'award.voteEnded': (award, period) => `ended the vote for ${award} (${formatPeriod(period)})`,
  'award.winnersPosted': (award, period) => `posted the winners of ${award} (${formatPeriod(period)}) on Discord`,

  'user.warned': (user, reason) => `warned ${user} (${getSanctionReasonLabel(reason)})`,
  'user.restricted': (user, reason) => `restricted ${user} (${getSanctionReasonLabel(reason)})`,
  'user.suspended': (user, reason) => `suspended ${user} (${getSanctionReasonLabel(reason)})`,
  'user.sanctionLifted': (user, level) => `lifted the ${sanctionLevels[level as SanctionLevel]?.label.toLowerCase() ?? 'sanction'} of ${user}`,

  'role.created': (role) => `created the role ${role}`,
  'role.edited': (role) => `edited the role ${role}`,
  'role.deleted': (role) => `deleted the role ${role}`,

  'abuse.blocked': (visitor) => `blocked ${visitor}`,
  'abuse.unblocked': (visitor) => `unblocked ${visitor}`,

  'settings.edited': (_, keys) => `changed the settings: ${listSettings(keys)}`,
};

const UNKNOWN = '(unknown)';

const getSanctionReasonLabel = (reason: string) => sanctionReasons[reason]?.label ?? reason;

/** Older entries don't have a reason */
const withReason = (text: string, reason: string) => (removalReasons[reason] ? `${text} (${removalReasons[reason].label})` : text);

export const getLogText = ({ action, target, detail }: AdminLogEntry) => {
  // Without a role, there is no name for it
  if (action === 'user.roleChanged') return detail ? `gave ${target ?? UNKNOWN} the role ${detail}` : `removed the role of ${target ?? UNKNOWN}`;

  return texts[action]?.(target ?? UNKNOWN, detail ?? UNKNOWN) ?? action;
};

export const getLogIcon = ({ action }: AdminLogEntry) => logAreas[action.split('.')[0]!]?.icon ?? 'fas:pen';
