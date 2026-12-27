/** Tags the user can pick for an upload */
export const useResourceTags = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('resource-tags', () => $api<string[]>('/resource/tags'), { default: () => [] });
};
