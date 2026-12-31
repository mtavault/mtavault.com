/** In milliseconds. Short enough for the browser to draw every frame in time. */
const MAX_WORK = 5;
const BUSY_DELAY = 30;

export type TakeBreak = () => Promise<void>;

export const pause = (delay = 0) => new Promise<void>((resolve) => setTimeout(resolve, delay));

/** Splits long work into small steps. Called often, but it only waits when the last break was too long ago or something more important is going on. */
export function createBreaks(isBusy: () => boolean): TakeBreak {
  let start = performance.now();

  return async () => {
    while (isBusy()) await pause(BUSY_DELAY);

    // Nobody can see a hidden page, and browsers make every break much longer there
    if (performance.now() - start < MAX_WORK || document.hidden) return;

    await pause();
    start = performance.now();
  };
}
