<script lang="ts" setup>
import { DEFAULT_PAINT } from '~/utils/model/paint';

defineProps<{
  /** In fullscreen, only what is inside of the view is visible */
  portal?: boolean | HTMLElement;
}>();

const color = defineModel<string>({ required: true });
</script>
<template>
  <UPopover :portal="portal" :content="{ side: 'top' }" :ui="{ content: 'z-502 p-3' }">
    <ModelViewerButton label="Vehicle color" :portal="portal">
      <span class="size-5 rounded-full ring-2 ring-white/80 ring-inset" :style="{ backgroundColor: color }" />
    </ModelViewerButton>
    <template #content>
      <div class="flex flex-col gap-3">
        <UColorPicker :model-value="color" @update:model-value="color = $event ?? DEFAULT_PAINT" />
        <UButton label="Reset" color="neutral" size="sm" block :disabled="color === DEFAULT_PAINT" @click="color = DEFAULT_PAINT" />
      </div>
    </template>
  </UPopover>
</template>
