import { Image } from '@tiptap/extension-image';
import type { NodeViewRendererProps } from '@tiptap/core';
import { alignAttribute } from './aligned-text';
import { MIN_IMAGE_WIDTH, formatImageLayout, getContentImage, parseImageLayout } from './content-image';
import { renderMarkdown } from './markdown';

/** Uploaded images for the description editor, with handles to resize them. The text only holds the path, so it survives a new address of the CDN. */
export const createEditorImage = (cdn: string) =>
  Image.extend({
    addAttributes() {
      return {
        src: { default: null, parseHTML: (element: HTMLElement) => element.getAttribute('data-path') },
        alt: { default: null },
        align: alignAttribute,
        width: { default: null, parseHTML: (element: HTMLElement) => Number(element.getAttribute('data-width')) || null },
      };
    },

    // Images copied from other sites have no path and are left out
    parseHTML: () => [{ tag: 'img[data-path]' }],

    renderHTML: ({ node }) => {
      const { src, alt, align, width } = node.attrs;
      return ['img', { src: getContentImage(src, cdn)?.src, alt, 'data-path': src, 'data-align': align, 'data-width': width }];
    },

    parseMarkdown: (token, helpers) => helpers.createNode('image', { src: token.href, alt: token.text, ...parseImageLayout(token.title) }),

    renderMarkdown: (node) => {
      const { src, alt, align, width } = node.attrs ?? {};
      const layout = formatImageLayout({ align, width });

      return `![${alt ?? ''}](${src}${layout && ` "${layout}"`})`;
    },

    addInputRules: () => [],

    addNodeView() {
      return (props) => createImageView(props, cdn);
    },
  });

function createImageView({ node: initialNode, view, getPos }: NodeViewRendererProps, cdn: string) {
  let node = initialNode;

  const dom = document.createElement('div');
  dom.className = 'content-image';
  // Keeps the default look of selected blocks away, this one has an outline
  dom.dataset.nodeViewWrapper = '';

  const img = document.createElement('img');
  img.draggable = false;
  dom.append(img);

  const show = (width: number | null) => {
    const image = getContentImage(node.attrs.src, cdn, width);

    // Setting the same address again would restart animations
    if (image && img.src !== image.src) img.src = image.src;
    if (image) {
      img.width = image.width;
      img.height = image.height;
    }

    img.alt = node.attrs.alt ?? '';
    dom.dataset.align = node.attrs.align;
  };

  const startResize = (event: PointerEvent, side: 'left' | 'right') => {
    event.preventDefault();
    event.stopPropagation();

    const handle = event.currentTarget as HTMLElement;
    const startX = event.clientX;
    const startWidth = img.offsetWidth;
    // The editor has a padding, so the parent would be too wide
    const { paddingLeft, paddingRight } = getComputedStyle(dom.parentElement!);
    const available = dom.parentElement!.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    const fullWidth = getContentImage(node.attrs.src, cdn)?.fullWidth ?? startWidth;
    const maxWidth = Math.floor(Math.min(available, fullWidth));

    let width: number | null = node.attrs.width;

    const move = ({ clientX }: PointerEvent) => {
      const distance = side === 'right' ? clientX - startX : startX - clientX;
      // A centered image grows on both sides
      const wanted = Math.round(startWidth + distance * (node.attrs.align === 'center' ? 2 : 1));

      // No fixed size at the maximum, so it also fills wider screens
      width = wanted >= maxWidth ? null : Math.max(MIN_IMAGE_WIDTH, wanted);
      show(width);
    };

    const stop = ({ type }: PointerEvent) => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);

      const position = getPos();
      if (type === 'pointercancel' || position === undefined || width === node.attrs.width) return show(node.attrs.width);

      view.dispatch(view.state.tr.setNodeAttribute(position, 'width', width));
    };

    handle.setPointerCapture(event.pointerId);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
  };

  for (const side of ['left', 'right'] as const) {
    const handle = document.createElement('span');
    handle.className = 'content-image-handle';
    handle.dataset.side = side;
    handle.addEventListener('pointerdown', (event) => startResize(event, side));
    // Otherwise the browser starts to drag the whole image
    handle.addEventListener('mousedown', (event) => event.preventDefault());
    dom.append(handle);
  }

  show(node.attrs.width);

  return {
    dom,
    update: (updated: typeof node) => {
      if (updated.type !== node.type) return false;

      node = updated;
      show(node.attrs.width);
      return true;
    },
    stopEvent: (event: Event) => (event.target as HTMLElement).classList?.contains('content-image-handle') ?? false,
    ignoreMutation: () => true,
  };
}
