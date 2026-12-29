<script lang="ts" setup>
import type { Editor } from '@tiptap/core';
import type { EditorToolbarItem } from '@nuxt/ui';
import { getAlignMenu } from '~/utils/editor/align-items';

// Shows the toolbar disabled until the editor is ready
const IDLE_EDITOR = { isEditable: false } as any;

const props = defineProps<{ editor?: Editor; isUploading: boolean }>();
const emit = defineEmits<{ addImages: [] }>();
const isLinkOpen = defineModel<boolean>('linkOpen', { default: false });

const TEXT_SIZE: EditorToolbarItem = {
  icon: 'fas:heading',
  trailingIcon: 'fas:chevron-down',
  tooltip: { text: 'Text size' },
  ui: { trailingIcon: 'size-2.5' },
  items: [
    { kind: 'paragraph', icon: 'fas:paragraph', label: 'Normal text' },
    { kind: 'heading', level: 2, icon: 'fas:h1', label: 'Large heading' },
    { kind: 'heading', level: 3, icon: 'fas:h2', label: 'Medium heading' },
    { kind: 'heading', level: 4, icon: 'fas:h3', label: 'Small heading' },
  ],
};

const listItemName = computed(() => (props.editor?.isActive('taskItem') ? 'taskItem' : 'listItem'));

const indentItems = computed<EditorToolbarItem[]>(() => [
  {
    icon: 'fas:outdent',
    tooltip: { text: 'Move out', kbds: ['shift', 'tab'] },
    disabled: !props.editor?.can().liftListItem(listItemName.value),
    onClick: () => props.editor?.chain().focus().liftListItem(listItemName.value).run(),
  },
  {
    icon: 'fas:indent',
    tooltip: { text: 'Move in', kbds: ['tab'] },
    disabled: !props.editor?.can().sinkListItem(listItemName.value),
    onClick: () => props.editor?.chain().focus().sinkListItem(listItemName.value).run(),
  },
]);

const items = computed<EditorToolbarItem[][]>(() => [
  [
    { kind: 'undo', icon: 'fas:rotate-left', tooltip: { text: 'Undo', kbds: ['meta', 'Z'] } },
    { kind: 'redo', icon: 'fas:rotate-right', tooltip: { text: 'Redo', kbds: ['meta', 'shift', 'Z'] } },
  ],
  [TEXT_SIZE],
  [
    { kind: 'mark', mark: 'bold', icon: 'fas:bold', tooltip: { text: 'Bold', kbds: ['meta', 'B'] } },
    { kind: 'mark', mark: 'italic', icon: 'fas:italic', tooltip: { text: 'Italic', kbds: ['meta', 'I'] } },
    { kind: 'mark', mark: 'underline', icon: 'fas:underline', tooltip: { text: 'Underline', kbds: ['meta', 'U'] } },
    { kind: 'mark', mark: 'strike', icon: 'fas:strikethrough', tooltip: { text: 'Strikethrough', kbds: ['meta', 'shift', 'S'] } },
    { kind: 'mark', mark: 'code', icon: 'fas:code', tooltip: { text: 'Inline code', kbds: ['meta', 'E'] } },
    { kind: 'clearFormatting', icon: 'fas:text-slash', tooltip: { text: 'Clear formatting' } },
  ],
  [{ slot: 'link' as const }, { icon: 'fas:image', tooltip: { text: 'Add images' }, loading: props.isUploading, onClick: () => emit('addImages') }],
  [
    { kind: 'bulletList', icon: 'fas:list-ul', tooltip: { text: 'List', kbds: ['meta', 'shift', '8'] } },
    { kind: 'orderedList', icon: 'fas:list-ol', tooltip: { text: 'Numbered list', kbds: ['meta', 'shift', '7'] } },
    { kind: 'taskList', icon: 'fas:list-check', tooltip: { text: 'Checklist', kbds: ['meta', 'shift', '9'] } },
    ...indentItems.value,
  ],
  [getAlignMenu(props.editor)],
  [
    { kind: 'blockquote', icon: 'fas:quote-left', tooltip: { text: 'Quote', kbds: ['meta', 'shift', 'B'] } },
    { kind: 'codeBlock', icon: 'fas:square-code', tooltip: { text: 'Code block', kbds: ['meta', 'alt', 'C'] } },
    { kind: 'horizontalRule', icon: 'fas:horizontal-rule', tooltip: { text: 'Divider' } },
  ],
]);
</script>
<template>
  <UEditorToolbar :editor="editor ?? IDLE_EDITOR" :items="items" class="flex-wrap border-b border-default p-1.5">
    <template #link>
      <PageStudioFormEditorLink v-model:open="isLinkOpen" :editor="editor" />
    </template>
  </UEditorToolbar>
</template>
