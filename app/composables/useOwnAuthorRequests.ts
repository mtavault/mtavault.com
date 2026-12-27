export type OwnAuthorRequest = { id: string; status: 'pending' | 'approved' | 'rejected'; requestedAt: string; author: { id: string; name: string } };

export const useOwnAuthorRequests = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('own-author-requests', () => $api<OwnAuthorRequest[]>('/author-claim/me'), { default: () => [] });
};
