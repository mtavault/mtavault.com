/** Old links still find an upload after its URL was changed. This sends visitors and search engines to the new one. */
export const useCurrentUrl = async ({ id, sfu }: { id: string; sfu: string }) => {
  const { name, params, query, hash } = useRoute();
  // Links with the id never change
  if (params.id === sfu || params.id === id) return;

  // Browsers remember a 301 otherwise, but another upload can use the old name at any time
  useResponseHeader('Cache-Control').value = 'no-store';

  await navigateTo({ name: name!, params: { ...params, id: sfu }, query, hash }, { redirectCode: 301, replace: true });
};
