/** Maps waiting for approval, shared by the sidebar and the review page */
export const usePendingUploads = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('pending-uploads', () => $api<{ total: number; waitingSince: string | null; data: any[] }>('/upload/pending'));
};
