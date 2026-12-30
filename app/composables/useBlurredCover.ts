import { useMissingFiles } from '~/composables/useMissingFiles';
import { getThumbnailPath, type ThumbnailSource } from '~/utils/thumbnail';

/** Tiny cover of a resource, blurred by the CDN. A live CSS blur would be expensive. */
export const useBlurredCover = () => {
  const img = useImage();
  const { isMissing } = useMissingFiles();

  const coverUrl = (resource: ThumbnailSource) => img(getThumbnailPath(resource), { width: 64, blur: 4 }, { provider: 'cdn' });

  /** Value for `background-image`, the second image shows up when the resource has no cover */
  const coverImage = (resource: ThumbnailSource) => {
    const fallback = 'url("/img/fallback-blur.webp")';
    // Its thumbnail found out already, the browser would try again on every hover
    if (isMissing(getThumbnailPath(resource))) return fallback;

    return `url("${coverUrl(resource)}"), ${fallback}`;
  };

  return {
    coverUrl,
    coverImage,
    /** Same, but dark enough for text. For the background of a card itself, a layer inside of it can cover the border when the page is zoomed. */
    tintedCoverImage: (resource: ThumbnailSource) =>
      `linear-gradient(color-mix(in oklab, var(--surface-solid) 70%, transparent), color-mix(in oklab, var(--surface-solid) 82%, transparent)), ${coverImage(resource)}`,
  };
};
