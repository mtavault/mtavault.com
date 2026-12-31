<script lang="ts" setup>
import { useModelFiles } from '~/composables/useModelFiles';
import { useYoutubeConsent } from '~/composables/useYoutubeConsent';
import { createImageBody, IMAGE_TYPES } from '~/utils/image-upload';
import type { PhotoSource } from '~/utils/resource-form';

const props = defineProps<{
  resourceId: string;
  /** Where the image is sent to */
  uploadUrl: string;
  /** Its thumbnail is used while there is no uploaded one */
  videoId?: string;
  /** Models and maps can use an image of their 3D view */
  photoSource?: PhotoSource;
  /** Takes the first image of a model without being asked */
  captureModel?: boolean;
}>();

const thumbnail = defineModel<string | null>({ required: true });
const isUploading = defineModel<boolean>('uploading', { default: false });

const { $api } = useNuxtApp();
const img = useImage();
const toast = useToast();

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const dropZone = useTemplateRef<HTMLElement>('dropZone');
const previewImage = useTemplateRef<HTMLImageElement>('previewImage');

const { isAllowed } = useYoutubeConsent();
const isVideoPreviewShown = ref(false);
const canLoadVideoPreview = computed(() => isAllowed.value || isVideoPreviewShown.value);

const previewUrl = computed(() => {
  // Can be a new one that isn't saved yet, so the API has no URL for it
  if (thumbnail.value) return img(`/${props.resourceId}/content/${thumbnail.value}`, { width: 500 }, { provider: 'cdn' });

  if (!props.videoId || !canLoadVideoPreview.value) return;

  return `https://i.ytimg.com/vi/${props.videoId}/mqdefault.jpg`;
});

/** The one that could not be loaded, another one can work */
const brokenUrl = ref<string>();
const isBroken = computed(() => Boolean(previewUrl.value) && previewUrl.value === brokenUrl.value);
const isShown = computed(() => Boolean(previewUrl.value) && !isBroken.value);
const isFromVideo = computed(() => !thumbnail.value && Boolean(props.videoId));

const emptyText = computed(() => {
  if (isBroken.value) return 'The image could not be loaded';

  return isFromVideo.value ? 'Taken from the video' : 'No thumbnail';
});

// Readable on every image
const buttonClass = 'bg-black/70 text-white hover:bg-black/90 disabled:bg-black/40';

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

const { captureModel } = useModelFiles(() => `${props.photoSource!.url}/files`);
const isViewOpen = ref(false);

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

const uploadPhoto = async (photo: File) => {
  await upload(photo);
  isViewOpen.value = false;
};

onMounted(() => {
  // The error can come before the page is ready
  if (previewImage.value?.complete && !previewImage.value.naturalWidth) brokenUrl.value = previewUrl.value;

  if (props.captureModel && props.photoSource?.type === 'model' && !thumbnail.value) uploadFirstImage();
});

const { isOverDropZone } = useDropZone(dropZone, { onDrop: (files) => upload(files?.[0]) });
</script>
<template>
  <div class="mt-2">
    <div
      ref="dropZone"
      class="relative grid aspect-video w-full max-w-96 place-items-center overflow-hidden rounded-lg bg-elevated"
      :class="[isShown ? 'ring ring-default' : 'border border-dashed border-accented', { 'ring-2 ring-primary': isOverDropZone }]"
    >
      <img v-if="isShown" ref="previewImage" :key="previewUrl" :src="previewUrl" alt="Current thumbnail" class="absolute inset-0 size-full object-cover" @error="brokenUrl = previewUrl" />
      <div v-else class="flex flex-col items-center gap-1 px-4 pb-8 text-center text-xs text-muted">
        <UIcon :name="isBroken ? 'fas:image-slash' : 'fas:image'" class="mb-1 size-6" />
        <p>{{ emptyText }}</p>
        <button v-if="isFromVideo && !canLoadVideoPreview" type="button" class="font-medium text-toned underline transition-colors hover:text-highlighted" @click="isVideoPreviewShown = true">
          Load preview from YouTube
        </button>
      </div>

      <span v-if="isShown && isFromVideo" class="absolute top-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">From the video</span>

      <div class="absolute inset-x-1.5 bottom-1.5 flex gap-1">
        <UButton
          :label="thumbnail ? 'Replace' : 'Upload'"
          icon="fas:cloud-arrow-up"
          size="xs"
          color="neutral"
          :class="buttonClass"
          :aria-label="thumbnail ? 'Replace the thumbnail' : 'Upload a thumbnail'"
          :disabled="isUploading"
          @click="fileInput?.click()"
        />
        <UButton
          v-if="photoSource"
          label="3D view"
          icon="fas:camera"
          size="xs"
          color="neutral"
          :class="buttonClass"
          aria-label="Take the thumbnail from the 3D view"
          :disabled="isUploading"
          @click="isViewOpen = true"
        />
        <UButton v-if="thumbnail" icon="fas:trash" size="xs" color="neutral" class="ms-auto" :class="buttonClass" aria-label="Remove the thumbnail" :disabled="isUploading" @click="thumbnail = null" />
      </div>

      <span v-if="isUploading" class="absolute inset-0 grid place-items-center bg-black/50">
        <UIcon name="fas:spinner-third" class="size-6 animate-spin text-white" />
      </span>
    </div>

    <input ref="fileInput" type="file" :accept="IMAGE_TYPES.join()" hidden @change="onFilePicked" />

    <PageStudioFormViewPhoto
      v-if="photoSource"
      v-model:open="isViewOpen"
      :source="photoSource"
      description="The thumbnail will match this view exactly."
      take-label="Use this view"
      close-label="Cancel"
      :loading="isUploading"
      @take="uploadPhoto"
    />
  </div>
</template>
