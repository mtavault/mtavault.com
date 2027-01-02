<script lang="ts" setup>
import type { PhotoSource } from '~/utils/resource-form';

const props = defineProps<{
  source: PhotoSource;
  /** Follows after how to move the view */
  description: string;
  takeLabel: string;
  closeLabel: string;
  /** Shown next to the buttons */
  note?: string;
  /** While the last photo is being saved */
  loading?: boolean;
  disabled?: boolean;
}>();
const emit = defineEmits<{ take: [photo: File] }>();

/** As large as possible. The view has the shape of the photo, so the width depends on the height that is left next to the title and the buttons. */
const SIZE_CLASS = 'max-w-[max(24rem,calc((100dvh-18rem)*16/9+3rem))]';

const isOpen = defineModel<boolean>('open', { required: true });

const toast = useToast();
const viewer = useTemplateRef('viewer');
const isMap = computed(() => props.source.type === 'map');
const help = computed(() => (isMap.value ? 'Move the camera to the desired position.' : 'Rotate the model to the desired position.'));

const take = async () => {
  try {
    emit('take', await viewer.value!.capture());
  } catch (err: any) {
    toast.add({ title: 'Could not take the photo', description: err?.message, icon: 'fas:triangle-exclamation', color: 'error' });
  }
};
</script>
<template>
  <UModal v-model:open="isOpen" title="Take from 3D view" :description="`${help} ${description}`" :ui="{ overlay: 'z-500', content: `z-501 ${SIZE_CLASS}`, footer: 'justify-end' }">
    <template #body>
      <LazyMapViewer v-if="isMap" ref="viewer" :source="source.url" active />
      <ModelViewer v-else ref="viewer" :source="source.url" still />
    </template>
    <template #footer>
      <p v-if="note" class="mr-auto text-sm text-muted tabular-nums" aria-live="polite">{{ note }}</p>
      <UButton :label="closeLabel" color="neutral" variant="ghost" @click="isOpen = false" />
      <UButton :label="takeLabel" icon="fas:camera" variant="solid" :disabled="disabled || !viewer?.isReady" :loading="loading" @click="take" />
    </template>
  </UModal>
</template>
