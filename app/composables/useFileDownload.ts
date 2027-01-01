const FRAME_ID = 'file-download';

/** A frame keeps the page open, and doesn't ask about unsaved changes like opening the link would */
const startDownload = (url: string) => {
  let frame = document.getElementById(FRAME_ID) as HTMLIFrameElement | null;

  if (!frame) {
    frame = document.createElement('iframe');
    frame.id = FRAME_ID;
    frame.hidden = true;
    document.body.appendChild(frame);
  }

  frame.src = url;
};

export const useFileDownload = () => {
  const toast = useToast();
  const { $api } = useNuxtApp();

  /** Until the browser takes over, which then shows the progress */
  const downloading = ref(false);

  const download = async (getUrl: () => Promise<string>) => {
    if (downloading.value) return;

    downloading.value = true;

    try {
      const url = await getUrl();

      // Errors inside of the frame would not be visible
      await $fetch(url, { method: 'HEAD' });
      startDownload(url);
    } catch (err: any) {
      toast.add({
        color: 'error',
        title: 'Could not download the file',
        description: err?.data?.message ?? 'Please try again.',
        icon: 'fas:user-robot-xmarks',
      });
    } finally {
      downloading.value = false;
    }
  };

  const downloadFile = (id: string, version?: string) =>
    download(async () => {
      const { url } = await $api<{ url: string }>(`/resource/${id}/download`, { query: { version } });

      return url;
    });

  return {
    downloading,
    download,
    downloadFile,
  };
};
