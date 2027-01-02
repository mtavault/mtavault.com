import type { WebGLRenderer } from 'three';

/** Pixels per pixel of the page, in both directions. More of them keep leaves, fences and distant textures sharp. */
const MAX_PIXEL_RATIO = 2;
/** As many as a 4K screen has, more would need too much memory */
const MAX_EXTRA_PIXELS = 3840 * 2160;

/** Milliseconds between two pictures */
const SLOW_FRAME = 22;
/** The page was in the background, or something was loading */
const LONGEST_FRAME = 250;
/** Pictures in a row that are looked at together */
const FRAMES = 40;
/** Single slow pictures don't matter */
const MAX_SLOW_SHARE = 0.5;

/** Draws more pixels than the screen has, until the graphics card turns out to be too slow for it */
export function createResolution(renderer: WebGLRenderer) {
  let hasExtraPixels = !window.matchMedia('(pointer: coarse)').matches;
  let size = { width: 0, height: 0 };
  let frames = 0;
  let slowFrames = 0;

  const getRatio = () => {
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    if (!hasExtraPixels) return ratio;

    return Math.max(ratio, Math.min(MAX_PIXEL_RATIO, Math.sqrt(MAX_EXTRA_PIXELS / (size.width * size.height))));
  };

  const update = () => {
    renderer.setPixelRatio(getRatio());
    renderer.setSize(size.width, size.height, false);
  };

  return {
    resize(width: number, height: number) {
      size = { width, height };
      update();
    },

    /** Before every picture, with the milliseconds since the browser was ready for the last one */
    check(duration: number) {
      if (!hasExtraPixels || duration > LONGEST_FRAME) return;

      frames++;
      if (duration > SLOW_FRAME) slowFrames++;
      if (frames < FRAMES) return;

      const isSlow = slowFrames / frames > MAX_SLOW_SHARE;
      frames = slowFrames = 0;
      if (!isSlow) return;

      hasExtraPixels = false;
      update();
    },
  };
}
