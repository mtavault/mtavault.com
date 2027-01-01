import { useFileUpload } from '~/composables/useFileUpload';
import type { VariantType } from '~/utils/resource';

export type UploadAuthor = { id: string | null; name: string };

export type ResourceUpload = {
  id: string;
  type: VariantType;
  fileName: string;
  size: number;
  /** Doesn't need a review if the file is safe */
  isTrusted: boolean;
  /** Only for maps */
  objects?: number;
  /** Names of the files in a model */
  models?: string[];
  /** The ones that replace a model of the game */
  modelPaths?: string[];
  /** Only for resources. Without a meta.xml, the kind can only be "Other". */
  hasMeta?: boolean;
  /** The texts are only there after an import */
  suggestion: {
    name: string;
    authors: UploadAuthor[];
    gamemode?: string;
    resourceType?: string;
    song?: { title: string; artist: string | null } | null;
    description?: string;
    content?: string;
    videoID?: string;
  };
  /** Only after an import from GitHub */
  source?: { repository: string; version: string | null; url: string; license: string | null };
};

export const useResourceUpload = () => {
  const { upload: send, ...state } = useFileUpload();

  const upload = (file: File, type: VariantType) => send<ResourceUpload>(`/upload?type=${type}`, file);

  return { upload, ...state };
};
