export type OwnAuthor = { id: string; name: string; resourceCount: number };

/** Author names linked to the account of the user */
export const useOwnAuthors = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('own-authors', () => $api<OwnAuthor[]>('/author/me'), { default: () => [] });
};
