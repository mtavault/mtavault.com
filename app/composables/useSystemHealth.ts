type Status = 'ok' | 'problem' | 'off' | 'waiting';

export type SystemDrive = { status: Status; free: number | null; total: number | null };

export type SystemJob = { id: string; status: Status; lastSuccessAt: string | null; error: string | null };

export type SystemError = {
  id: number;
  level: 'error' | 'warning';
  /** The part of the API it comes from */
  source: string;
  message: string;
  stack: string | null;
  /** How often the same thing happened */
  count: number;
  firstAt: string;
  lastAt: string;
};

/** "off" is for everything that is not set up, and "waiting" for jobs before their first run */
export type SystemHealth = {
  startedAt: string;
  checkedAt: string;
  /** The drive with all uploads */
  storage: SystemDrive;
  /** The drive of the server and Docker, null if the uploads are on the same one */
  system: SystemDrive | null;
  downloads: { status: Status };
  discord: { status: Status; missingChannels: number };
  backup: { status: Status; lastAt: string | null };
  jobs: SystemJob[];
  errors: SystemError[];
};

const DAY = 24 * 60 * 60 * 1000;

/** Older ones are only in the list */
export const getRecentErrors = ({ errors }: SystemHealth) => errors.filter(({ lastAt }) => Date.now() - new Date(lastAt).getTime() < DAY);

/** Shared by the sidebar, the overview and the page. The checks can take a few seconds, so no page waits for them. */
export const useSystemHealth = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('system-health', () => $api<SystemHealth>('/admin/health'), { server: false, lazy: true });
};
