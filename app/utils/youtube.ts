const VIDEO_ID = /^[\w-]{11}$/;
const VIDEO_LINK = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/;

/** Takes a link or the plain id. Returns undefined if it is neither. */
export function getYoutubeId(value: string) {
  const text = value.trim();
  if (VIDEO_ID.test(text)) return text;

  return text.match(VIDEO_LINK)?.[1];
}
