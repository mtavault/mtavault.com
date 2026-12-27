export const useFileDownload = () => {
  const toast = useToast();

  const completed = ref(false);
  const downloading = ref(false);
  const progress = ref(0);

  const downloadFile = async (id: string, fileName: string, version?: string) => {
    const config = useRuntimeConfig().public;
    completed.value = false;
    downloading.value = true;
    progress.value = 0;

    try {
      const query = version ? `?version=${encodeURIComponent(version)}` : '';
      const response = await fetch(`${config.api}/resource/${id}/download${query}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`${response.statusText} (code:${response.status})`);
      }

      const contentLength = response.headers.get('content-length');

      let downloadedBytes = 0;
      const totalBytes = contentLength ? Number(contentLength) : 0;

      if (!response.body) {
        throw new Error('Streaming is not supported');
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        chunks.push(value);
        downloadedBytes += value.length;

        if (totalBytes > 0) {
          progress.value = Math.min(100, Math.round((downloadedBytes / totalBytes) * 100));
        }
      }

      const blob = new Blob(chunks);

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = blobUrl;
      // Every version is stored as a zip, but the saved file names have no extension
      link.download = /\.zip$/i.test(fileName) ? fileName : `${fileName}.zip`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(blobUrl);

      progress.value = 100;
      completed.value = true;
    } catch (err) {
      toast.add({
        color: 'error',
        title: 'Download Failed',
        description: err instanceof Error ? err.message : 'Unknown Error',
        icon: 'fas:user-robot-xmarks',
      });
    } finally {
      downloading.value = false;
    }
  };

  return {
    downloading,
    downloadFile,
    completed,
    progress,
  };
};
