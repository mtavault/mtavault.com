/** How many uploads are waiting for approval, shared by the sidebar and the overview */
export const usePendingUploads = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('pending-uploads', () => $api<{ total: number; waitingSince: string | null }>('/upload/pending/summary'));
};
