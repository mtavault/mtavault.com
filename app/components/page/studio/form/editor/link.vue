<script lang="ts" setup>
import type { Editor } from '@tiptap/core';
import { parseLink } from '~/utils/editor/link';

const props = defineProps<{ editor?: Editor }>();
const isOpen = defineModel<boolean>('open', { default: false });

const address = ref('');
const error = ref('');

const isActive = computed(() => props.editor?.isActive('link') ?? false);
const isDisabled = computed(() => !props.editor || props.editor.isActive('image') || props.editor.isActive('codeBlock'));

watch(isOpen, () => {
  address.value = props.editor?.getAttributes('link').href ?? '';
  error.value = '';
});

const save = () => {
  const href = parseLink(address.value);
  if (!href) {
    error.value = 'Enter a valid link, such as mtavault.com';
    return;
  }

  const { editor } = props;
  const chain = editor!.chain().focus();

  // Without a selected text, the link itself is the text
  if (editor!.state.selection.empty && !isActive.value) {
    chain.insertContent({ type: 'text', text: address.value.trim(), marks: [{ type: 'link', attrs: { href } }] }).run();
  } else {
    chain.extendMarkRange('link').setLink({ href }).run();
  }

  isOpen.value = false;
};

const remove = () => {
  props.editor!.chain().focus().extendMarkRange('link').unsetLink().run();
  isOpen.value = false;
};
</script>
<template>
  <UPopover v-model:open="isOpen" :ui="{ content: 'w-80 p-3' }">
    <UTooltip text="Link" :kbds="['meta', 'K']" :disabled="isOpen">
      <UButton
        icon="fas:link"
        color="neutral"
        variant="ghost"
        active-color="primary"
        active-variant="soft"
        size="sm"
        aria-label="Link"
        :active="isActive"
        :aria-pressed="isActive"
        :disabled="isDisabled"
      />
    </UTooltip>

    <template #content>
      <UFormField label="Link" :error="error || undefined">
        <!-- Not a form, as it would be inside of the one with all fields -->
        <UInput v-model="address" placeholder="https://" autofocus class="w-full" @keydown.enter.prevent="save" />
      </UFormField>

      <div class="mt-3 flex justify-end gap-2">
        <UButton v-if="isActive" label="Remove" color="neutral" variant="ghost" size="sm" @click="remove" />
        <UButton :label="isActive ? 'Save' : 'Add link'" size="sm" @click="save" />
      </div>
    </template>
  </UPopover>
</template>
