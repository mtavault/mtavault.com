<script lang="ts" setup>
import type { EditorToolbarItem } from '@nuxt/ui';
import editorTheme from '#build/ui/editor';
import { AlignedHeading, AlignedParagraph, setAlign } from '~/utils/editor/aligned-text';
import { createEditorImage } from '~/utils/editor/image';
import { renderMarkdown } from '~/utils/editor/markdown';
import { createImageBody, IMAGE_TYPES } from '~/utils/image-upload';

const PLACEHOLDER = 'What should people know about it?';
const TEXT_CLASS = 'rich-text min-h-48 p-4!';

// Shows the toolbar disabled until the editor is ready
const IDLE_EDITOR = { isEditable: false } as any;

const props = defineProps<{ imageUrl: string }>();
const content = defineModel<string>({ required: true });

const { $api } = useNuxtApp();
const { cdn } = useRuntimeConfig().public;
const toast = useToast();

const editorRef = useTemplateRef<any>('editorRef');
const editor = computed(() => editorRef.value?.editor);
const isReady = ref(false);

watch(editor, (value) => {
  if (!value || value.isInitialized) {
    isReady.value = Boolean(value);
    return;
  }

  // It changes its height once more while it is created
  value.on('create', () => {
    isReady.value = true;
  });
});

/** The editor only exists in the browser. Until then the same text takes its space, so nothing moves. */
const preview = computed(() => {
  const html = renderMarkdown(content.value, cdn);

  // The editor adds an empty line when the text doesn't end with a paragraph
  return /<\/p>\s*$/.test(html) && !/<img[^>]*><\/p>\s*$/.test(html) ? html : `${html}<p><br></p>`;
});

const ContentImage = createEditorImage(cdn);

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const isUploading = ref(false);

const uploadImage = async (file: File) => {
  const { path } = await $api<{ path: string }>(props.imageUrl, { method: 'POST', body: createImageBody(file) });

  // Brackets would end the image text in markdown
  const alt = file.name
    .replace(/\.\w+$/, '')
    .replace(/[\\[\]_*`\s]+/g, ' ')
    .trim();
  // Behind the selection, a selected image would be replaced otherwise
  editor.value
    ?.chain()
    .focus()
    .insertContentAt(editor.value.state.selection.to, { type: 'image', attrs: { src: path, alt } })
    .run();
};

const uploadImages = async (files: File[]) => {
  isUploading.value = true;

  for (const file of files) {
    try {
      await uploadImage(file);
    } catch (err: any) {
      toast.add({ title: `Could not add ${file.name}`, description: err?.data?.message ?? err?.message, icon: 'fas:triangle-exclamation', color: 'error' });
    }
  }

  isUploading.value = false;
};

const onFilesPicked = () => {
  const files = [...(fileInput.value?.files ?? [])];
  // Allows to pick the same file again
  if (fileInput.value) fileInput.value.value = '';

  uploadImages(files);
};

const getImages = (transfer: DataTransfer | null) => [...(transfer?.files ?? [])].filter((file) => file.type.startsWith('image/'));

// Keeps the line that is typed above the floating save bar
const SCROLL_SPACE = { top: 5, right: 5, bottom: 96, left: 5 };

const editorProps = {
  scrollThreshold: SCROLL_SPACE,
  scrollMargin: SCROLL_SPACE,
  handlePaste: (_view: unknown, event: ClipboardEvent) => {
    const images = getImages(event.clipboardData);
    // Office apps add a picture of the copied text
    if (!images.length || event.clipboardData?.getData('text/plain')) return false;

    uploadImages(images);
    return true;
  },
  handleDrop: (view: any, event: DragEvent) => {
    const images = getImages(event.dataTransfer);
    if (!images.length) return false;

    event.preventDefault();
    const position = view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (position) editor.value?.commands.setTextSelection(position.pos);

    uploadImages(images);
    return true;
  },
};

const alignItems = computed<EditorToolbarItem[]>(() => {
  const options = [
    { align: 'left', icon: 'fas:align-left', label: 'Align left' },
    { align: 'center', icon: 'fas:align-center', label: 'Center' },
    { align: 'right', icon: 'fas:align-right', label: 'Align right' },
  ] as const;

  return options.map(({ align, icon, label }) => ({
    icon,
    tooltip: { text: label },
    active: editor.value?.isActive({ align }) ?? false,
    onClick: () => setAlign(editor.value, align),
  }));
});

const toolbar = computed<EditorToolbarItem[][]>(() => [
  [
    { kind: 'heading', level: 2, icon: 'fas:heading', tooltip: { text: 'Heading' } },
    { kind: 'mark', mark: 'bold', icon: 'fas:bold', tooltip: { text: 'Bold' } },
    { kind: 'mark', mark: 'italic', icon: 'fas:italic', tooltip: { text: 'Italic' } },
    { kind: 'mark', mark: 'strike', icon: 'fas:strikethrough', tooltip: { text: 'Strikethrough' } },
    { kind: 'link', icon: 'fas:link', tooltip: { text: 'Link the selected text' } },
  ],
  [
    { kind: 'bulletList', icon: 'fas:list-ul', tooltip: { text: 'List' } },
    { kind: 'orderedList', icon: 'fas:list-ol', tooltip: { text: 'Numbered list' } },
    { kind: 'blockquote', icon: 'fas:quote-left', tooltip: { text: 'Quote' } },
    { kind: 'codeBlock', icon: 'fas:code', tooltip: { text: 'Code' } },
    { icon: 'fas:image', tooltip: { text: 'Add images' }, loading: isUploading.value, onClick: () => fileInput.value?.click() },
  ],
  alignItems.value,
  [
    { kind: 'undo', icon: 'fas:rotate-left', tooltip: { text: 'Undo' } },
    { kind: 'redo', icon: 'fas:rotate-right', tooltip: { text: 'Redo' } },
  ],
]);

const imageToolbar = computed<EditorToolbarItem[][]>(() => [
  alignItems.value,
  [
    {
      icon: 'fas:expand',
      tooltip: { text: 'Original size' },
      disabled: !editor.value?.getAttributes('image').width,
      onClick: () => editor.value?.chain().focus().updateAttributes('image', { width: null }).run(),
    },
  ],
]);

// The focus moves into the menu when it is used with the keyboard
const shouldShowImageToolbar = ({ editor: current, view, element }: any) => current.isActive('image') && (view.hasFocus() || element.contains(document.activeElement));
</script>
<template>
  <div class="w-full rounded-md bg-elevated focus-within:ring-2 focus-within:ring-primary">
    <UEditorToolbar :editor="editor ?? IDLE_EDITOR" :items="toolbar" class="flex-wrap border-b border-default p-1.5" />

    <template v-if="!isReady">
      <div v-if="content" :class="[editorTheme.slots.base, TEXT_CLASS]" inert v-html="preview" />
      <div v-else :class="[editorTheme.slots.base, TEXT_CLASS]" inert>
        <p class="text-dimmed">{{ PLACEHOLDER }}</p>
      </div>
    </template>

    <input ref="fileInput" type="file" :accept="IMAGE_TYPES.join()" multiple hidden @change="onFilesPicked" />

    <!-- Only offers what the page can show, which leaves out mentions and underlines. Images, paragraphs and headings have their own extensions. -->
    <UEditor
      v-show="isReady"
      ref="editorRef"
      v-model="content"
      content-type="markdown"
      :placeholder="PLACEHOLDER"
      aria-label="Description"
      :image="false"
      :extensions="[ContentImage, AlignedParagraph, AlignedHeading]"
      :editor-props="editorProps"
      :mention="false"
      :starter-kit="{ underline: false, paragraph: false, heading: false }"
      :ui="{ base: TEXT_CLASS }"
    />

    <UEditorToolbar v-if="editor" :editor="editor" :items="imageToolbar" layout="bubble" :should-show="shouldShowImageToolbar" />
  </div>
</template>
