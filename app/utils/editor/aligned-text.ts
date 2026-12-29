import { Heading } from '@tiptap/extension-heading';
import { Paragraph } from '@tiptap/extension-paragraph';
import type { Editor, JSONContent, MarkdownParseResult, MarkdownToken } from '@tiptap/core';
import { joinAlign, splitAlign, type Align } from './align';
import { HEADING_LEVELS, limitHeadingLevel } from './heading';
import { renderMarkdown } from './markdown';

export const alignAttribute = {
  default: 'left',
  // The style comes from text copied out of other programs
  parseHTML: (element: HTMLElement) => ['center', 'right'].find((align) => align === (element.dataset.align || element.style.textAlign)) ?? 'left',
  renderHTML: ({ align }: Record<string, any>) => (align === 'left' ? {} : { 'data-align': align }),
};

function takeAlign(token: MarkdownToken) {
  const last = token.tokens?.at(-1);
  const { text, align } = splitAlign(last?.type === 'text' ? (last.text ?? '') : '');
  if (align === 'left') return { token, align };

  const tokens = token.tokens!.slice(0, -1);
  if (text) tokens.push({ ...last, text, raw: text });

  return { token: { ...token, tokens }, align };
}

function withAlign(result: MarkdownParseResult, align: Align): MarkdownParseResult {
  if (align === 'left' || Array.isArray(result) || !('type' in result)) return result;

  return { ...result, attrs: { ...result.attrs, align } };
}

// List items are written without a paragraph around them, so they have no place for the marker
const isListItem = (type?: string | null) => type === 'listItem' || type === 'taskItem';
const renderAlign = (markdown: string, node: JSONContent, parentType?: string | null) => (isListItem(parentType) ? markdown : joinAlign(markdown, node.attrs?.align ?? 'left'));

export const AlignedParagraph = Paragraph.extend({
  addAttributes() {
    return { ...this.parent?.(), align: alignAttribute };
  },
  parseMarkdown(this: any, original, helpers) {
    const { token, align } = takeAlign(original);
    return withAlign(this.parent(token, helpers), align);
  },
  renderMarkdown(this: any, node, helpers, context) {
    return renderAlign(this.parent(node, helpers, context), node, context.parentType);
  },
});

export const AlignedHeading = Heading.extend({
  addAttributes() {
    return { ...this.parent?.(), align: alignAttribute };
  },
  parseMarkdown(this: any, original, helpers) {
    const { token, align } = takeAlign(original);
    return withAlign(this.parent({ ...token, depth: limitHeadingLevel(token.depth ?? 0) }, helpers), align);
  },
  renderMarkdown(this: any, node, helpers, context) {
    return renderAlign(this.parent(node, helpers, context), node, context.parentType);
  },
}).configure({ levels: [...HEADING_LEVELS] });

/** Aligns everything in the selection, images as well as text */
export const setAlign = (editor: Editor, align: Align) =>
  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const { from, to } = tr.selection;

      tr.doc.nodesBetween(from, to, (node, position, parent) => {
        const isListText = isListItem(parent?.type.name) && node.isTextblock;
        if ('align' in node.attrs && !isListText) tr.setNodeAttribute(position, 'align', align);
      });

      return true;
    })
    .run();
