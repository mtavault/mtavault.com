import type { SystemDrive, SystemHealth, SystemJob } from '~/composables/useSystemHealth';
import { formatCount, formatTimeAgo } from './format';

/** `problem` is for the overview, where only the ones with a problem are shown */
export type SystemCheck = { id: string; label: string; icon: string; status: SystemHealth['storage']['status']; text: string; problem: string };

const GB = 1024 ** 3;

const formatSpace = (bytes: number) => (bytes >= 1024 * GB ? `${(bytes / 1024 / GB).toFixed(1)} TB` : `${(bytes / GB).toFixed(bytes < 10 * GB ? 1 : 0)} GB`);

const jobLabels: Record<string, { label: string; icon: string }> = {
  votes: { label: 'Opening and closing votes', icon: 'fas:check-to-slot' },
  votingPosts: { label: 'Posting votes on Discord', icon: 'fab:discord' },
  logins: { label: 'Discord user refresh', icon: 'fas:key' },
  awards: { label: 'Giving out automatic awards', icon: 'fas:award' },
  cleanup: { label: 'Deleting old abuse entries', icon: 'fas:trash' },
  ytDlp: { label: 'Updating yt-dlp', icon: 'fab:youtube' },
  removals: { label: 'Deleting old removal entries', icon: 'fas:trash' },
  sanctions: { label: 'Deleting old sanctions', icon: 'fas:trash' },
  adminLog: { label: 'Deleting old admin log entries', icon: 'fas:trash' },
};

const getDriveCheck = (id: string, label: string, { status, free, total }: SystemDrive): SystemCheck => {
  const look = { id, label, icon: 'fas:hard-drive', status };
  if (free === null || total === null) return { ...look, text: 'The drive could not be read', problem: `${label} cannot be read` };

  return { ...look, text: `${formatSpace(free)} of ${formatSpace(total)} free`, problem: `${label} almost full` };
};

const getDiscordText = ({ status, missingChannels }: SystemHealth['discord']) => {
  if (status === 'off') return 'Not set up';

  if (missingChannels) return `${formatCount(missingChannels, 'selected channel')} could not be found. Please select another one in the settings or the award.`;

  return status === 'ok' ? 'The bot is connected and all selected channels exist' : 'The bot could not connect';
};

const getBackupText = ({ status, lastAt }: SystemHealth['backup']) => {
  if (status === 'off') return 'Not set up. The API needs the folder of the backups in BACKUP_LOCATION.';

  return lastAt ? `Last backup ${formatTimeAgo(lastAt)}` : 'No backup was found in the folder';
};

const downloadTexts: Partial<Record<SystemCheck['status'], string>> = { ok: 'The server responds', problem: 'The server does not respond, so files cannot be downloaded', off: 'Not set up' };

export const getSystemChecks = ({ storage, system, downloads, discord, backup }: SystemHealth): SystemCheck[] => [
  getDriveCheck('storage', 'Storage drive', storage),
  ...(system ? [getDriveCheck('system', 'System drive', system)] : []),
  { id: 'downloads', label: 'Download server', icon: 'fas:download', status: downloads.status, text: downloadTexts[downloads.status] ?? '', problem: 'Download server does not respond' },
  {
    id: 'discord',
    label: 'Discord',
    icon: 'fab:discord',
    status: discord.status,
    text: getDiscordText(discord),
    problem: discord.missingChannels ? 'Discord channel not found' : 'Discord bot not connected',
  },
  { id: 'backup', label: 'Backup', icon: 'fas:database', status: backup.status, text: getBackupText(backup), problem: backup.lastAt ? 'Last backup is too old' : 'No backup found' },
];

const getJobText = ({ status, lastSuccessAt, error }: SystemJob) => {
  if (status === 'off') return 'Disabled';

  const lastRun = lastSuccessAt ? `Last completed ${formatTimeAgo(lastSuccessAt)}` : 'No run since the last start of the API';

  return error ? `${lastRun}. Last attempt failed: ${error}` : lastRun;
};

export const getJobChecks = ({ jobs }: SystemHealth): SystemCheck[] =>
  jobs.map((job) => {
    const { label, icon } = jobLabels[job.id] ?? { label: job.id, icon: 'fas:gear' };

    return { id: job.id, label, icon, status: job.status, text: getJobText(job), problem: `${label} failed` };
  });

export const getSystemProblems = (health?: SystemHealth | null) => (health ? [...getSystemChecks(health), ...getJobChecks(health)].filter(({ status }) => status === 'problem') : []);
