/** What is needed to find the thumbnail of a resource */
export type ThumbnailSource = { id: string; thumbnail?: string | null };

/** Path on the CDN. An uploaded image replaces the one of the video. */
export const getThumbnailPath = ({ id, thumbnail }: ThumbnailSource) => (thumbnail ? `/${id}/content/${thumbnail}` : `/${id}/images/yt-thumbnail.webp`);
