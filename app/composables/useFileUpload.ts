/** Fetch can't tell how much was sent already, so this uses a XMLHttpRequest */
export const useFileUpload = () => {
  const config = useRuntimeConfig().public;
  const progress = ref(0);
  const isUploading = ref(false);
  let request: XMLHttpRequest | undefined;

  const send = <T>(path: string, body: FormData) =>
    new Promise<T | undefined>((resolve, reject) => {
      request = new XMLHttpRequest();
      request.open('POST', `${config.api}${path}`);
      request.withCredentials = true;
      request.responseType = 'json';

      request.upload.onprogress = ({ loaded, total }) => {
        progress.value = Math.round((loaded / total) * 100);
      };
      request.onload = () => {
        const { status, response } = request!;
        if (status >= 200 && status < 300 && response) resolve(response);
        else reject(new Error(response?.message ?? 'The upload failed. Please try again.'));
      };
      request.onerror = () => reject(new Error('The connection was lost. Please try again.'));
      request.onabort = () => resolve(undefined);
      request.send(body);
    });

  /** Returns nothing if it was cancelled */
  const upload = async <T>(path: string, file: File, fields: Record<string, string> = {}): Promise<T | undefined> => {
    const body = new FormData();
    for (const [name, value] of Object.entries(fields)) body.append(name, value);
    body.append('file', file);

    progress.value = 0;
    isUploading.value = true;

    try {
      return await send<T>(path, body);
    } finally {
      isUploading.value = false;
    }
  };

  const cancel = () => request?.abort();

  onScopeDispose(cancel);

  return { upload, cancel, progress, isUploading };
};
