import type { VariantType } from '~/utils/resource';

export type UploadAuthor = { id: string | null; name: string };

export type ResourceUpload = {
  id: string;
  type: VariantType;
  fileName: string;
  size: number;
  /** Only for maps */
  objects?: number;
  /** Names of the files in a model */
  models?: string[];
  suggestion: { name: string; authors: UploadAuthor[]; gamemode?: string; resourceType?: string };
};

/** Fetch can't tell how much was sent already, so this uses a XMLHttpRequest */
export const useResourceUpload = () => {
  const config = useRuntimeConfig().public;
  const progress = ref(0);
  const isUploading = ref(false);
  let request: XMLHttpRequest | undefined;

  const send = (file: File, type: VariantType) =>
    new Promise<ResourceUpload | undefined>((resolve, reject) => {
      const body = new FormData();
      body.append('file', file);

      request = new XMLHttpRequest();
      request.open('POST', `${config.api}/upload?type=${type}`);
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
  const upload = async (file: File, type: VariantType): Promise<ResourceUpload | undefined> => {
    progress.value = 0;
    isUploading.value = true;

    try {
      return await send(file, type);
    } finally {
      isUploading.value = false;
    }
  };

  const cancel = () => request?.abort();

  onScopeDispose(cancel);

  return { upload, cancel, progress, isUploading };
};
