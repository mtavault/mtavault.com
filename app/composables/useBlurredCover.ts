/** Tiny cover of a resource, blurred by the CDN. A live CSS blur would be expensive. */
export const useBlurredCover = () => {
  const img = useImage();
  const coverUrl = (id: string) => img(`/${id}/images/yt-thumbnail.webp`, { width: 64, blur: 4 }, { provider: 'cdn' });

  return {
    coverUrl,
    /** Value for `background-image`, the second image shows up when the resource has no cover */
    coverImage: (id: string) => `url("${coverUrl(id)}"), url("/img/fallback-blur.webp")`,
  };
};
