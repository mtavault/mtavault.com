/** What is needed to show the thumbnail of a resource. `thumbnail` is only set for uploaded images, the URL can also be the one of the video. */
export type ThumbnailSource = { id: string; thumbnail?: string | null; thumbnailUrl: string | null };
