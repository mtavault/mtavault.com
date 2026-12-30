import type { FoundUser } from '~/utils/award';

/** The API finds nothing for less */
export const MIN_SEARCH_LENGTH = 2;

/** Best match first. Uploads are the main results, so a failure here must not hide them. */
export const useUserSearch = () => {
  const { $api } = useNuxtApp();

  return (search: string) => $api<FoundUser[]>('/user/search/suggestions', { query: { search } }).catch(() => []);
};
