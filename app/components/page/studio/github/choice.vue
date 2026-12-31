<script lang="ts" setup>
import type { ReleaseChoice } from '~/composables/useGitHubImport';

defineProps<{ choice: ReleaseChoice; disabled?: boolean }>();

const picked = defineModel<{ file?: string; folder?: string }>({ required: true });

const texts = {
  file: { label: 'File', description: 'This release contains several files. Select the one you want to import.' },
  folder: { label: 'Resource', description: 'This repository contains several resources. Select the one you want to import.' },
};
</script>
<template>
  <UFormField :label="texts[choice.field].label" :description="texts[choice.field].description" required>
    <USelectMenu
      :model-value="picked[choice.field]"
      :items="choice.options"
      placeholder="Please select"
      :disabled="disabled"
      size="lg"
      class="w-full"
      :ui="{ content: 'z-502' }"
      @update:model-value="picked = { ...picked, [choice.field]: $event }"
    />
  </UFormField>
</template>
