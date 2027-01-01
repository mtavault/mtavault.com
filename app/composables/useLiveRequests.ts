import type { UnusualVisitor } from '~/composables/useUnusualVisitors';

/** A request that a visitor sent to the API. The id rises with every request. */
export type LiveRequest = Pick<UnusualVisitor, 'user' | 'address' | 'program' | 'canBlockProgram'> & {
  id: number;
  at: string;
  method: string;
  /** Without the query */
  path: string;
  status: number;
  /** In milliseconds */
  duration: number;
  /** Crawlers, link previews and scripts, by what they call themselves */
  isBot: boolean;
};

/** The API doesn't keep more either */
const MAX_REQUESTS = 1000;
const INTERVAL = 2000;

/** Asks for new ones every few seconds, unless it is paused or the tab is in the background */
export const useLiveRequests = () => {
  const { $api } = useNuxtApp();
  const visibility = useDocumentVisibility();

  const requests = shallowRef<LiveRequest[]>([]);
  const isPaused = ref(false);
  const isLoaded = ref(false);
  const hasError = ref(false);

  const load = async () => {
    try {
      const latest = await $api<LiveRequest[]>('/admin/abuse/requests', { query: { after: requests.value[0]?.id } });

      if (latest.length) requests.value = [...latest, ...requests.value].slice(0, MAX_REQUESTS);
      isLoaded.value = true;
      hasError.value = false;
    } catch {
      hasError.value = true;
    }
  };

  // The next one only starts after the last one is done, so a slow answer can't add the same requests twice
  const { start, stop } = useTimeoutFn(
    async () => {
      if (!isPaused.value && visibility.value === 'visible') await load();

      start();
    },
    INTERVAL,
    { immediate: false },
  );

  onMounted(async () => {
    await load();
    start();
  });
  onScopeDispose(stop);

  return { requests, isPaused, isLoaded, hasError };
};
