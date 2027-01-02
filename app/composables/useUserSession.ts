import type { RawRule } from '@casl/ability';
import type { Sanction } from '~/utils/sanction';

const REFRESH_AFTER = 60_000;

export type SessionUser = {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl: string | null;
  role?: { name: string; rules: RawRule[] } | null;
  /** What currently applies to the account */
  sanctions: Sanction[];
};

export const useUserSession = () => {
  const { $api } = useNuxtApp();
  const user = useState<SessionUser | null>('mv-session', () => null);
  /** Stays false until the API has said whether the visitor is logged in */
  const ready = useState('mv-auth-ready', () => false);
  const loadedAt = useState('mv-session-loaded-at', () => 0);

  const load = async () => {
    // Set before the request, so quick page changes don't send it twice
    loadedAt.value = Date.now();

    try {
      user.value = await $api<SessionUser>('/auth/me');
      ready.value = true;
    } catch (error: any) {
      if (error?.statusCode === 401) {
        user.value = null;
        ready.value = true;
        return;
      }

      // The API has a problem, which says nothing about the login. The next page change tries again.
      loadedAt.value = 0;
    }
  };

  /** Notices a changed role or an expired login */
  const refresh = async () => {
    // The first time comes from the server, whose clock can be ahead of the one of the visitor
    const age = Math.abs(Date.now() - loadedAt.value);
    if (age > REFRESH_AFTER) await load();
  };

  return {
    loggedIn: computed(() => Boolean(user.value)),
    ready: computed(() => ready.value),
    user: computed(() => user.value),
    load,
    refresh,
  };
};
