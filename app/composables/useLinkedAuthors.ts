export type LinkedAuthor = {
  id: string;
  name: string;
  resourceCount: number;
  userId: string;
  user: { username: string; displayName: string; avatarUrl: string | null } | null;
};

export const useLinkedAuthors = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('linked-authors', () => $api<LinkedAuthor[]>('/author/linked'));
};
