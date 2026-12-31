<script lang="ts" setup>
defineProps<{
  /** Where the 3D view gets the model from */
  filesUrl: string;
  title: string;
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

const take = async () => {
  try {
    emit('take', await viewer.value!.capture());
  } catch (err: any) {
    toast.add({ title: 'Could not take the photo', description: err?.message, icon: 'fas:triangle-exclamation', color: 'error' });
  }
};
</script>
<template>
  <UModal v-model:open="isOpen" :title="title" :description="description" :ui="{ overlay: 'z-500', content: 'z-501 max-w-3xl', footer: 'justify-end' }">
    <template #body>
      <ModelViewer ref="viewer" :files-url="filesUrl" still />
    </template>
    <template #footer>
      <p v-if="note" class="mr-auto text-sm text-muted tabular-nums" aria-live="polite">{{ note }}</p>
      <UButton :label="closeLabel" color="neutral" variant="ghost" @click="isOpen = false" />
      <UButton :label="takeLabel" icon="fas:camera" variant="solid" :disabled="disabled || !viewer?.isReady" :loading="loading" @click="take" />
    </template>
  </UModal>
</template>
