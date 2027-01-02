/** Some trees are exported with slightly less than 255, and many maps use 254. Nobody can see that, but something see-through doesn't hide what is behind it. */
const SOLID_ALPHA = 240;

/** From 0 to 1 */
export const isSolid = (opacity: number) => opacity * 255 >= SOLID_ALPHA;
