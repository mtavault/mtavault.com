export type AuthorRequest = {
  id: string;
  message: string | null;
  requestedAt: string;
  author: { id: string; name: string; resourceCount: number; samples: { name: string; sfu: string; type: 'map' | 'model' | 'resource' }[] };
  user: { id: string; username: string; displayName: string; avatarUrl: string | null };
};

/** Open requests, shared by the sidebar, the overview and the review page */
export const useAuthorRequests = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('pending-author-requests', () => $api<AuthorRequest[]>('/author-claim'));
};
