type Color = [red: number, green: number, blue: number];

/** Every value is a factor, 1 changes nothing */
type ColorStyle = { label: string; saturation: number; contrast: number; /** For the dark parts of the picture */ shadows: Color; /** For the bright parts */ lights: Color };

const NEUTRAL: Color = [1, 1, 1];

export const COLOR_STYLES = {
  none: { label: 'None', saturation: 1, contrast: 1, shadows: NEUTRAL, lights: NEUTRAL },
  vivid: { label: 'Vivid', saturation: 1.4, contrast: 1.12, shadows: NEUTRAL, lights: NEUTRAL },
  cinematic: { label: 'Cinematic', saturation: 0.95, contrast: 1.15, shadows: [0.85, 1.02, 1.15], lights: [1.1, 1, 0.86] },
  warm: { label: 'Warm', saturation: 1.05, contrast: 1.03, shadows: [1.08, 1, 0.9], lights: [1.1, 1, 0.84] },
  cold: { label: 'Cold', saturation: 0.95, contrast: 1.03, shadows: [0.88, 1, 1.15], lights: [0.9, 1, 1.1] },
  mono: { label: 'Black and white', saturation: 0, contrast: 1.15, shadows: NEUTRAL, lights: NEUTRAL },
} satisfies Record<string, ColorStyle>;

export type ColorStyleName = keyof typeof COLOR_STYLES;
