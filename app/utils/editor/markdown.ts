import MarkdownIt from 'markdown-it';
import { splitAlign } from './align';
import { getContentImage, parseImageLayout } from './content-image';
import { limitHeadingLevel } from './heading';
import { taskLists, underline } from './markdown-plugins';

// Written by users: html stays disabled and links to scripts are dropped by markdown-it
const markdown = new MarkdownIt({ html: false, linkify: true }).use(underline).use(taskLists);

markdown.renderer.rules.image = (tokens, index, options, env) => {
  const token = tokens[index]!;
  const alt = markdown.utils.escapeHtml(token.content);

  const { align, width } = parseImageLayout(token.attrGet('title'));
  const image = getContentImage(token.attrGet('src'), env.cdn, width);
  if (!image) return alt;

  const src = markdown.utils.escapeHtml(image.src);
  return `<img src="${src}" width="${image.width}" height="${image.height}" alt="${alt}" data-align="${align}" loading="lazy">`;
};

markdown.core.ruler.push('heading_levels', (state) => {
  for (const token of state.tokens) {
    if (token.type.startsWith('heading_')) token.tag = `h${limitHeadingLevel(Number(token.tag.slice(1)))}`;
  }
});

markdown.core.ruler.push('align', (state) => {
  state.tokens.forEach((token, index) => {
    const last = token.type === 'inline' ? token.children?.at(-1) : undefined;
    if (last?.type !== 'text') return;

    const { text, align } = splitAlign(last.content);
    if (align === 'left') return;

    last.content = text;
    // The tag around the text comes right before it
    state.tokens[index - 1]?.attrSet('data-align', align);
  });
});

markdown.renderer.rules.link_open = (tokens, index, options, env, self) => {
  tokens[index]!.attrSet('target', '_blank');
  tokens[index]!.attrSet('rel', 'nofollow ugc noopener noreferrer');

  return self.renderToken(tokens, index, options);
};

/** The result is safe to use with v-html */
export const renderMarkdown = (text: string, cdn: string) => markdown.render(text, { cdn });
