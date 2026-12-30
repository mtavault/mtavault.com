/** Paths on the CDN that could not be loaded. Shared by all cards until the page is loaded again, otherwise every hover would request them again. */
const missingFiles = shallowReactive(new Set<string>());

export const useMissingFiles = () => ({
  isMissing: (path: string) => missingFiles.has(path),
  /** Only for error events, which the server doesn't have. There it would be shared by all visitors. */
  markMissing: (path: string) => {
    missingFiles.add(path);
  },
});
