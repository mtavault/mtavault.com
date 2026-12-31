<script lang="ts" setup>
import type { EditorToolbarItem } from '@nuxt/ui';
import editorTheme from '#build/ui/editor';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { getAlignItems } from '~/utils/editor/align-items';
import { AlignedHeading, AlignedParagraph } from '~/utils/editor/aligned-text';
import { createEditorImage } from '~/utils/editor/image';
import { renderMarkdown } from '~/utils/editor/markdown';
import { createImageBody, IMAGE_TYPES } from '~/utils/image-upload';

const PLACEHOLDER = '...';
const TEXT_CLASS = 'rich-text min-h-48 p-4!';

const props = defineProps<{ imageUrl: string }>();
const content = defineModel<string>({ required: true });

const { $api } = useNuxtApp();
const { cdn } = useRuntimeConfig().public;
const toast = useToast();

const editorRef = useTemplateRef<any>('editorRef');
const editor = computed(() => editorRef.value?.editor);
const isReady = ref(false);

/** What the editor shows, which can be written in another way than the saved text */
const text = ref(content.value);

/**
 * The editor writes Markdown in its own way, like "-" instead of "*" for lists, and does that without any input.
 * `written` is how it writes `original`, so only a real change counts as one. Missing while a text is loaded.
 */
let original = content.value;
let written: string | undefined;
let current = content.value;

const finishLoading = () => {
  written = editor.value.getMarkdown().trim();
};

const update = (value: string) => {
  text.value = value;
  if (written === undefined) return;

  current = value.trim() === written ? original : value;
  content.value = current;
};

// Someone else has changed it, for example by discarding the changes
watch(content, async (value) => {
  if (value === current) return;

  original = value;
  current = value;
  written = undefined;
  text.value = value;

  // The editor has the new text by then
  await nextTick();
  if (isReady.value) finishLoading();
});

const start = () => {
  finishLoading();
  isReady.value = true;
};

watch(editor, (value) => {
  if (!value) {
    isReady.value = false;
    return;
  }

  if (value.isInitialized) return start();

  // It changes its height and the text once more while it is created
  value.on('create', start);
});

/** The editor only exists in the browser. Until then the same text takes its space, so nothing moves. */
const preview = computed(() => {
  const html = renderMarkdown(content.value, cdn);

  // The editor adds an empty line when the text doesn't end with a paragraph
  return /<\/p>\s*$/.test(html) && !/<img[^>]*><\/p>\s*$/.test(html) ? html : `${html}<p><br></p>`;
});

const ContentImage = createEditorImage(cdn);
const NestedTaskItem = TaskItem.configure({ nested: true });

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const isUploading = ref(false);
const isLinkOpen = ref(false);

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
  handleKeyDown: (_view: unknown, event: KeyboardEvent) => {
    if (event.key !== 'k' || !(event.ctrlKey || event.metaKey)) return false;

    event.preventDefault();
    isLinkOpen.value = true;
    return true;
  },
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

const imageToolbar = computed<EditorToolbarItem[][]>(() => [
  getAlignItems(editor.value),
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
    <PageStudioFormEditorToolbar v-model:link-open="isLinkOpen" :editor="editor" :is-uploading="isUploading" @add-images="fileInput?.click()" />

    <template v-if="!isReady">
      <div v-if="content" :class="[editorTheme.slots.base, TEXT_CLASS]" inert v-html="preview" />
      <div v-else :class="[editorTheme.slots.base, TEXT_CLASS]" inert>
        <p class="text-dimmed">{{ PLACEHOLDER }}</p>
      </div>
    </template>

    <input ref="fileInput" type="file" :accept="IMAGE_TYPES.join()" multiple hidden @change="onFilesPicked" />

    <!-- Only offers what the page can show, which leaves out mentions. Images, paragraphs and headings have their own extensions. -->
    <UEditor
      v-show="isReady"
      ref="editorRef"
      :model-value="text"
      content-type="markdown"
      :placeholder="PLACEHOLDER"
      aria-label="Description"
      :image="false"
      :extensions="[ContentImage, AlignedParagraph, AlignedHeading, TaskList, NestedTaskItem]"
      :editor-props="editorProps"
      :mention="false"
      :starter-kit="{ paragraph: false, heading: false }"
      :ui="{ base: TEXT_CLASS }"
      @update:model-value="update"
    />

    <UEditorToolbar v-if="editor" :editor="editor" :items="imageToolbar" layout="bubble" :should-show="shouldShowImageToolbar" />
  </div>
</template>
