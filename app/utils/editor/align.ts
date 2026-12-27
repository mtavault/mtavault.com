export type Align = 'left' | 'center' | 'right';

/** Markdown knows no text alignment, so it is written at the end of the paragraph or heading: "Hello {.center}" */
const ALIGN_MARKER = /\s?\{\.(center|right)\}$/;

export function splitAlign(text: string) {
  const match = text.match(ALIGN_MARKER);
  if (!match) return { text, align: 'left' as Align };

  return { text: text.slice(0, match.index), align: match[1] as Align };
}

export const joinAlign = (text: string, align: Align) => (!text || align === 'left' ? text : `${text} {.${align}}`);
