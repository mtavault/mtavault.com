/** The message is null while everyone can upload */
export type UploadPause = { message: string | null };

/** The API refuses uploads during a pause, so nobody should fill in anything first */
export const useUploadPause = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('upload-pause', () => $api<UploadPause>('/upload/pause'), { default: () => ({ message: null }) });
};
