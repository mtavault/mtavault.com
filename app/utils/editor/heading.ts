/** The page already has its own h1, and more than three sizes are hard to tell apart */
export const HEADING_LEVELS = [2, 3, 4] as const;

/** Text from elsewhere can have the other levels, they get the closest size */
export const limitHeadingLevel = (level: number) => Math.min(Math.max(level, HEADING_LEVELS[0]), HEADING_LEVELS.at(-1)!);
