<script lang="ts" setup>
import { createImageBody, IMAGE_TYPES } from '~/utils/image-upload';
import { getThumbnailPath } from '~/utils/thumbnail';

const props = defineProps<{
  resourceId: string;
  /** Where the image is sent to */
  uploadUrl: string;
  /** Its thumbnail is used while there is no uploaded one */
  videoId?: string;
}>();

const thumbnail = defineModel<string | null>({ required: true });
const isUploading = defineModel<boolean>('uploading', { default: false });

const { $api } = useNuxtApp();
const img = useImage();
const toast = useToast();

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const dropZone = useTemplateRef<HTMLElement>('dropZone');

const previewUrl = computed(() => {
  if (thumbnail.value) return img(getThumbnailPath({ id: props.resourceId, thumbnail: thumbnail.value }), { width: 500 }, { provider: 'cdn' });

  return props.videoId && `https://i.ytimg.com/vi/${props.videoId}/mqdefault.jpg`;
});

const upload = async (file: File | undefined) => {
  if (!file || isUploading.value) return;

  isUploading.value = true;

  try {
    const { fileName } = await $api<{ fileName: string }>(props.uploadUrl, { method: 'POST', body: createImageBody(file) });
    thumbnail.value = fileName;
  } catch (err: any) {
    toast.add({ title: 'Could not add the thumbnail', description: err?.data?.message ?? err?.message, icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isUploading.value = false;
  }
};

const onFilePicked = () => {
  const file = fileInput.value?.files?.[0];
  upload(file);

  // Allows to pick the same file again
  if (fileInput.value) fileInput.value.value = '';
};

const { isOverDropZone } = useDropZone(dropZone, { onDrop: (files) => upload(files?.[0]) });
</script>
<template>
  <div ref="dropZone" class="mt-2 flex flex-wrap items-center gap-4">
    <button
      type="button"
      class="relative grid aspect-video w-64 max-w-full shrink-0 place-items-center overflow-hidden rounded-lg bg-elevated text-muted outline-primary transition-colors hover:bg-accented focus-visible:outline-2"
      :class="[previewUrl ? 'ring ring-default' : 'border border-dashed border-accented', { 'ring-2 ring-primary': isOverDropZone }]"
      :aria-label="thumbnail ? 'Replace the thumbnail' : 'Upload a thumbnail'"
      :disabled="isUploading"
      @click="fileInput?.click()"
    >
      <img v-if="previewUrl" :key="previewUrl" :src="previewUrl" alt="Current thumbnail" class="absolute inset-0 size-full object-cover" />
      <UIcon v-else name="fas:image" class="size-8" />

      <span v-if="isUploading" class="absolute inset-0 bg-black/50" />
    </button>

    <input ref="fileInput" type="file" :accept="IMAGE_TYPES.join()" hidden @change="onFilePicked" />

    <div class="flex flex-col items-start gap-2">
      <div class="flex flex-wrap gap-2">
        <UButton :label="thumbnail ? 'Replace image' : 'Upload image'" icon="fas:cloud-arrow-up" color="neutral" :loading="isUploading" @click="fileInput?.click()" />
        <UButton v-if="thumbnail" label="Remove" color="neutral" variant="ghost" :disabled="isUploading" @click="thumbnail = null" />
      </div>
      <p class="text-xs text-muted">JPG, PNG, WebP or GIF, up to 10 MB. 16:9 fits best.</p>
      <p v-if="!thumbnail && videoId" class="text-xs text-muted">Currently taken from the video.</p>
    </div>
  </div>
</template>
