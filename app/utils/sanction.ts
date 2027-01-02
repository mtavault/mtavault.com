import { formatDate } from './format';

export type SanctionLevel = 'warning' | 'restriction' | 'suspension';

/** One that currently applies */
export type Sanction = {
  id: string;
  level: SanctionLevel;
  /** Empty if it's not a restriction */
  areas: string[];
  reason: string;
  /** What the user was told in addition to the reason */
  message: string | null;
  createdAt: string;
  /** Missing if it is permanent, or a warning */
  expiresAt: string | null;
};

/** With what only administrators can see */
export type ListedSanction = Sanction & { note: string | null };

export type SanctionForm = { level: SanctionLevel; areas: string[]; reason?: string; duration: string; message: string; note: string };

type Level = { label: string; icon: string; color: 'warning' | 'error'; hint: string; action: string };

export const sanctionLevels: Record<SanctionLevel, Level> = {
  warning: { label: 'Warning', icon: 'fas:triangle-exclamation', color: 'warning', hint: 'The user has to confirm a notice. Nothing is blocked.', action: 'Warn' },
  restriction: { label: 'Restriction', icon: 'fas:lock', color: 'warning', hint: 'Blocks the selected areas. Everything else can still be used.', action: 'Restrict' },
  suspension: {
    label: 'Suspension',
    icon: 'fas:ban',
    color: 'error',
    hint: 'The user can only browse, download and delete their own comments. Any role has no effect during this time.',
    action: 'Suspend',
  },
};

export const sanctionAreas: Record<string, string> = {
  comment: 'Commenting',
  upload: 'Uploading and editing',
  report: 'Reporting',
  vote: 'Voting',
};

/** The API tells the user the same labels */
export const sanctionReasons: Record<string, { label: string; hint: string }> = {
  spam: { label: 'Spam', hint: 'Advertising, or the same content again and again.' },
  harassment: { label: 'Harassment', hint: 'Insults or threatens other users.' },
  inappropriate: { label: 'Inappropriate content', hint: 'Hateful or sexual comments or uploads.' },
  malicious: { label: 'Malicious files', hint: 'Uploaded files with a backdoor or other harmful code.' },
  copyright: { label: 'Repeated copyright violations', hint: 'Keeps uploading the work of others without permission.' },
  other: { label: 'Other', hint: 'Requires a message to the user.' },
};

const PERMANENT = 'permanent';

export const sanctionDurations = [
  { label: '1 day', value: '1' },
  { label: '3 days', value: '3' },
  { label: '7 days', value: '7' },
  { label: '30 days', value: '30' },
  { label: '90 days', value: '90' },
  { label: 'Permanent', value: PERMANENT },
];

export const getSanctionDays = (duration: string) => (duration === PERMANENT ? null : Number(duration));

/** The API checks both too */
export const MAX_SANCTION_MESSAGE_LENGTH = 500;
export const MAX_SANCTION_NOTE_LENGTH = 1000;

const getEnd = ({ expiresAt }: Sanction) => (expiresAt ? `until ${formatDate(expiresAt)}` : 'permanently');

/** For administrators, like "Suspended until Jan 9, 2027" */
export const getSanctionLabel = (sanction: Sanction) => {
  if (sanction.level === 'warning') return 'Warning not confirmed';

  return `${sanction.level === 'suspension' ? 'Suspended' : 'Restricted'} ${getEnd(sanction)}`;
};

export const getSanctionReason = ({ reason }: Sanction) => sanctionReasons[reason]?.label ?? reason;

export const getSanctionAreas = ({ areas }: Sanction) => areas.map((area) => sanctionAreas[area] ?? area).join(', ');

/** For the user it is about */
export const getSanctionTitle = (sanction: Sanction) => {
  if (sanction.level === 'warning') return 'You have received a warning';

  return `Your account has been ${sanction.level === 'suspension' ? 'suspended' : 'restricted'} ${getEnd(sanction)}`;
};
