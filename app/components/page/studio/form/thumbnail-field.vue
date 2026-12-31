<script lang="ts" setup>
import { useModelFiles } from '~/composables/useModelFiles';
import { useYoutubeConsent } from '~/composables/useYoutubeConsent';
import { createImageBody, IMAGE_TYPES } from '~/utils/image-upload';

const props = defineProps<{
  resourceId: string;
  /** Where the image is sent to */
  uploadUrl: string;
  /** Its thumbnail is used while there is no uploaded one */
  videoId?: string;
  /** Models can use an image of their 3D view */
  modelFilesUrl?: string;
  /** Takes the first image of the 3D view without being asked */
  captureModel?: boolean;
}>();

const thumbnail = defineModel<string | null>({ required: true });
const isUploading = defineModel<boolean>('uploading', { default: false });

const { $api } = useNuxtApp();
const img = useImage();
const toast = useToast();

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const dropZone = useTemplateRef<HTMLElement>('dropZone');

const { isAllowed } = useYoutubeConsent();
const isVideoPreviewShown = ref(false);
const canLoadVideoPreview = computed(() => isAllowed.value || isVideoPreviewShown.value);

const previewUrl = computed(() => {
  // Can be a new one that isn't saved yet, so the API has no URL for it
  if (thumbnail.value) return img(`/${props.resourceId}/content/${thumbnail.value}`, { width: 500 }, { provider: 'cdn' });

  if (!props.videoId || !canLoadVideoPreview.value) return;

  return `https://i.ytimg.com/vi/${props.videoId}/mqdefault.jpg`;
});

const send = async (file: File) => {
  try {
    const { fileName } = await $api<{ fileName: string }>(props.uploadUrl, { method: 'POST', body: createImageBody(file) });
    thumbnail.value = fileName;
  } catch (err: any) {
    toast.add({ title: 'Could not add the thumbnail', description: err?.data?.message ?? err?.message, icon: 'fas:triangle-exclamation', color: 'error' });
  }
};

const upload = async (file: File | undefined) => {
  if (!file || isUploading.value) return;

  isUploading.value = true;
  await send(file);
  isUploading.value = false;
};

const onFilePicked = () => {
  const file = fileInput.value?.files?.[0];
  upload(file);

  // Allows to pick the same file again
  if (fileInput.value) fileInput.value.value = '';
};

const { captureModel } = useModelFiles(() => props.modelFilesUrl!);
const modelViewer = useTemplateRef('modelViewer');
const isModelOpen = ref(false);

/** Only a suggestion, so nothing is shown if it doesn't work */
const uploadFirstImage = async () => {
  isUploading.value = true;

  try {
    const image = await captureModel();
    if (image) await send(image);
  } catch (err) {
    console.warn('Could not create a thumbnail of the model', err);
  } finally {
    isUploading.value = false;
  }
};

const uploadView = async () => {
  await upload(await modelViewer.value?.capture());
  isModelOpen.value = false;
};

onMounted(() => {
  if (props.captureModel && props.modelFilesUrl && !thumbnail.value) uploadFirstImage();
});

const { isOverDropZone } = useDropZone(dropZone, { onDrop: (files) => upload(files?.[0]) });
</script>
<template>
  <div ref="dropZone" class="@container mt-2">
    <div class="flex flex-wrap items-center gap-4">
      <button
        type="button"
        class="relative grid aspect-video w-full shrink-0 @md:w-64 place-items-center overflow-hidden rounded-lg bg-elevated text-muted outline-primary transition-colors hover:bg-accented focus-visible:outline-2"
        :class="[previewUrl ? 'ring ring-default' : 'border border-dashed border-accented', { 'ring-2 ring-primary': isOverDropZone }]"
        :aria-label="thumbnail ? 'Replace the thumbnail' : 'Upload a thumbnail'"
        :disabled="isUploading"
        @click="fileInput?.click()"
      >
        <img v-if="previewUrl" :key="previewUrl" :src="previewUrl" alt="Current thumbnail" class="absolute inset-0 size-full object-cover" />
        <UIcon v-else name="fas:image" class="size-8" />

        <span v-if="isUploading" class="absolute inset-0 grid place-items-center bg-black/50">
          <UIcon name="fas:spinner-third" class="size-6 animate-spin text-white" />
        </span>
      </button>

      <input ref="fileInput" type="file" :accept="IMAGE_TYPES.join()" hidden @change="onFilePicked" />

      <div class="flex flex-col items-start gap-2">
        <div class="flex flex-wrap gap-2">
          <UButton :label="thumbnail ? 'Replace image' : 'Upload image'" icon="fas:cloud-arrow-up" color="neutral" :loading="isUploading" @click="fileInput?.click()" />
          <UButton v-if="modelFilesUrl" label="Take from 3D view" icon="fas:camera" color="neutral" :disabled="isUploading" @click="isModelOpen = true" />
          <UButton v-if="thumbnail" label="Remove" color="neutral" variant="ghost" :disabled="isUploading" @click="thumbnail = null" />
        </div>
        <p class="text-xs text-muted">JPG, PNG, WebP or GIF, up to 10 MB. 16:9 fits best.</p>
        <p v-if="!thumbnail && videoId" class="text-xs text-muted">
          Currently taken from the video.
          <button v-if="!canLoadVideoPreview" type="button" class="font-medium text-toned underline transition-colors hover:text-highlighted" @click="isVideoPreviewShown = true">
            Load preview from YouTube
          </button>
        </p>
      </div>
    </div>

    <UModal
      v-if="modelFilesUrl"
      v-model:open="isModelOpen"
      title="Take from 3D view"
      description="Rotate the model to the desired position. The thumbnail will match this view exactly."
      :ui="{ overlay: 'z-500', content: 'z-501 max-w-3xl', footer: 'justify-end' }"
    >
      <template #body>
        <ModelViewer ref="modelViewer" :files-url="modelFilesUrl" still />
      </template>
      <template #footer>
        <UButton label="Cancel" color="neutral" variant="ghost" @click="isModelOpen = false" />
        <UButton label="Use this view" icon="fas:camera" variant="solid" :disabled="!modelViewer?.isReady" :loading="isUploading" @click="uploadView" />
      </template>
    </UModal>
  </div>
</template>
