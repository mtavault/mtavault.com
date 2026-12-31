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
  <UModal v-model:open="isOpen" title="Take from 3D view" :description="`${help} ${description}`" :ui="{ overlay: 'z-500', content: 'z-501 max-w-3xl', footer: 'justify-end' }">
    <template #body>
      <LazyMapViewer v-if="isMap" ref="viewer" :source="source.url" active />
      <ModelViewer v-else ref="viewer" :source="`${source.url}/files`" still />
    </template>
    <template #footer>
      <p v-if="note" class="mr-auto text-sm text-muted tabular-nums" aria-live="polite">{{ note }}</p>
      <UButton :label="closeLabel" color="neutral" variant="ghost" @click="isOpen = false" />
      <UButton :label="takeLabel" icon="fas:camera" variant="solid" :disabled="disabled || !viewer?.isReady" :loading="loading" @click="take" />
    </template>
  </UModal>
</template>
