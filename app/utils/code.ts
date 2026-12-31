import { getExtension } from '~/utils/zip-file';

export type CodeTokenType = 'comment' | 'string' | 'number' | 'keyword' | 'name';
export type CodePart = { text: string; type?: CodeTokenType };

/** Only some of them are on the screen, so a long file doesn't need to be colored as a whole */
export type CodeBlock = { firstLine: number; lines: number; text: string; ranges: { start: number; end: number; type: CodeTokenType }[] };

type Language = { pattern: RegExp };

const LINES_PER_BLOCK = 200;
/** A script can be written in one line */
const MAX_COLORED = 50_000;

// The names of the groups are the types. Repeated parts are limited or can't overlap, so a file that was made to be slow can't block the page.
const LUA: Language = {
  pattern:
    /(?<comment>--\[(=*)\[[\s\S]*?(?:\]\2\]|$)|--[^\n]*)|(?<string>\[(=*)\[[\s\S]*?(?:\]\4\]|$)|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?)|(?<keyword>\b(?:and|break|do|else|elseif|end|false|for|function|goto|if|in|local|nil|not|or|repeat|return|then|true|until|while)\b)|(?<number>\b(?:0x[\da-f]+|\d+(?:\.\d+)?)\b)|(?<name>\b[a-z_]\w{0,60}(?=\s{0,5}\())/gi,
};
const XML: Language = {
  pattern: /(?<comment><!--[\s\S]*?(?:-->|$))|(?<string>"[^"<]*"|'[^'<]*')|(?<keyword><[/?]?[\w:-]+|[/?]?>)|(?<name>\b[\w:-]{1,60}(?=\s{0,5}=))/g,
};
const OTHER: Language = {
  pattern:
    /(?<comment>\/\*[\s\S]*?(?:\*\/|$)|(?<!:)\/\/[^\n]*)|(?<string>"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?)|(?<keyword>\b(?:const|else|false|float[234]?|for|function|if|let|null|return|struct|true|var|void|while)\b)|(?<number>\b\d+(?:\.\d+)?\b)/g,
};

const LANGUAGES: Record<string, Language> = { lua: LUA, xml: XML, map: XML, html: XML, htm: XML, js: OTHER, json: OTHER, css: OTHER, fx: OTHER, hlsl: OTHER, php: OTHER };

/** Can change the order of the text on the screen or are not visible at all, so code could be hidden with them */
const HIDDEN_CHARACTERS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;

/** The lines are the same as in the file check */
export const prepareCode = (text: string) =>
  text
    .replace(/^\ufeff/, '')
    .replace(/\r\n?/g, '\n')
    .replace(HIDDEN_CHARACTERS, (character) => `⟨U+${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}⟩`);

export const countLines = (code: string) => code.split('\n').length;

export function getCodeBlocks(code: string, path: string): CodeBlock[] {
  const lines = code.split('\n');
  const blocks: CodeBlock[] = [];

  for (let i = 0; i < lines.length; i += LINES_PER_BLOCK) {
    const part = lines.slice(i, i + LINES_PER_BLOCK);
    blocks.push({ firstLine: i + 1, lines: part.length, text: `${part.join('\n')}\n`, ranges: [] });
  }

  const language = LANGUAGES[getExtension(path)];
  if (language) addRanges(blocks, code, language);

  return blocks;
}

/** Looks at the whole code, because a comment can start in another block */
function addRanges(blocks: CodeBlock[], code: string, { pattern }: Language) {
  let blockStart = 0;
  let current = 0;

  for (const match of code.matchAll(pattern)) {
    const end = match.index + match[0].length;
    const type = Object.keys(match.groups!).find((name) => match.groups![name] !== undefined) as CodeTokenType;

    while (match.index >= blockStart + blocks[current]!.text.length) blockStart += blocks[current++]!.text.length;

    for (let i = current, start = blockStart; i < blocks.length && start < end; start += blocks[i++]!.text.length) {
      const block = blocks[i]!;
      block.ranges.push({ start: Math.max(0, match.index - start), end: Math.min(block.text.length, end - start), type });
    }
  }
}

export function colorBlock({ text, ranges }: CodeBlock): CodePart[] {
  if (text.length > MAX_COLORED) return [{ text }];

  const parts: CodePart[] = [];
  let position = 0;

  for (const { start, end, type } of ranges) {
    if (start > position) parts.push({ text: text.slice(position, start) });
    parts.push({ text: text.slice(start, end), type });
    position = end;
  }

  return [...parts, { text: text.slice(position) }];
}
