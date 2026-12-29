import type { Editor } from '@tiptap/core';
import type { EditorToolbarItem } from '@nuxt/ui';
import { setAlign } from './aligned-text';

const OPTIONS = [
  { align: 'left', icon: 'fas:align-left', label: 'Align left' },
  { align: 'center', icon: 'fas:align-center', label: 'Center' },
  { align: 'right', icon: 'fas:align-right', label: 'Align right' },
] as const;

/** Buttons for images */
export const getAlignItems = (editor?: Editor): EditorToolbarItem[] =>
  OPTIONS.map(({ align, icon, label }) => ({
    icon,
    tooltip: { text: label },
    active: editor?.isActive({ align }) ?? false,
    onClick: () => editor && setAlign(editor, align),
  }));

/** The same as one menu, which shows the current alignment */
export const getAlignMenu = (editor?: Editor): EditorToolbarItem => ({
  icon: OPTIONS.find(({ align }) => editor?.isActive({ align }))?.icon ?? OPTIONS[0].icon,
  trailingIcon: 'fas:chevron-down',
  tooltip: { text: 'Alignment' },
  ui: { trailingIcon: 'size-2.5' },
  items: OPTIONS.map(({ align, icon, label }) => ({
    icon,
    label,
    onSelect: () => {
      if (editor) setAlign(editor, align);
    },
  })),
});
