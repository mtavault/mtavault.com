import type { ContentProblem } from '~/utils/admin';

/** How many uploads are incomplete, shared by the overview and the list */
export const useContentProblems = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('content-problems', () => $api<{ problem: ContentProblem; count: number }[]>('/admin/problems'));
};
