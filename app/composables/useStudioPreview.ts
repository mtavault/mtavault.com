import type { UploadActivity } from '~/utils/activity';

const REFRESH_AFTER = 60_000;

/** The numbers in the menu of the header, they stay while it is closed */
export const useStudioPreview = () => {
  const { $api } = useNuxtApp();
  const activity = useState<(UploadActivity & { uploads: number }) | null>('studio-preview', () => null);
  const loadedAt = useState('studio-preview-loaded-at', () => 0);
  const hasFailed = useState('studio-preview-failed', () => false);

  const load = async () => {
    if (Date.now() - loadedAt.value < REFRESH_AFTER) return;

    // Set before the request, so opening the menu again doesn't send it twice
    loadedAt.value = Date.now();
    hasFailed.value = false;

    try {
      activity.value = await $api<UploadActivity & { uploads: number }>('/studio/activity');
    } catch {
      // The links work without the numbers, opening the menu again tries it once more
      loadedAt.value = 0;
      hasFailed.value = true;
    }
  };

  return { activity, hasFailed, load };
};
