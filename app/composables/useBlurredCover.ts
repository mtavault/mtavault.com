import { getThumbnailPath, type ThumbnailSource } from '~/utils/thumbnail';

/** Tiny cover of a resource, blurred by the CDN. A live CSS blur would be expensive. */
export const useBlurredCover = () => {
  const img = useImage();
  const coverUrl = (resource: ThumbnailSource) => img(getThumbnailPath(resource), { width: 64, blur: 4 }, { provider: 'cdn' });

  return {
    coverUrl,
    /** Value for `background-image`, the second image shows up when the resource has no cover */
    coverImage: (resource: ThumbnailSource) => `url("${coverUrl(resource)}"), url("/img/fallback-blur.webp")`,
  };
};
