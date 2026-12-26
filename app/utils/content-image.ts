import type { Align } from './align';

type ImageLayout = { align: Align; width: number | null };

const CONTENT_IMAGE = /^\/[0-9a-f]{24}\/content\/[0-9a-f-]{36}-(\d+)x(\d+)\.webp$/;
const LAYOUT = /^(center|right)?\s?(\d{1,4})?$/;

export const MIN_IMAGE_WIDTH = 48;

/** Markdown knows no size or position, so they are stored as the image title, for example "center 400" */
export function parseImageLayout(title: string | null | undefined): ImageLayout {
  const [, align, width] = title?.match(LAYOUT) ?? [];

  return { align: (align as Align) ?? 'left', width: width ? Number(width) : null };
}

export function formatImageLayout({ align, width }: ImageLayout) {
  return [align === 'left' ? null : align, width].filter(Boolean).join(' ');
}

/** Only knows images uploaded here. Others would load from foreign servers, which reveals the visitors to them. */
export function getContentImage(path: string | null | undefined, cdn: string, wantedWidth: number | null = null) {
  const size = path?.match(CONTENT_IMAGE);
  if (!size) return;

  const fullWidth = Number(size[1]);
  const fullHeight = Number(size[2]);

  // Never larger than the file, it would only get blurry
  const width = wantedWidth ? Math.min(fullWidth, Math.max(MIN_IMAGE_WIDTH, wantedWidth)) : fullWidth;
  const height = Math.max(1, Math.round((fullHeight * width) / fullWidth));

  return { src: cdn.replace(/\/$/, '') + path, width, height, fullWidth };
}
