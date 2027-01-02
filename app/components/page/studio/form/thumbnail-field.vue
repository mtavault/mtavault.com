<script lang="ts" setup>
import type { DropdownMenuItem } from '@nuxt/ui';
import { useMapScene } from '~/composables/useMapScene';
import { useModelFiles } from '~/composables/useModelFiles';
import { useYoutubeConsent } from '~/composables/useYoutubeConsent';
import { whenAborted } from '~/utils/abort';
import { createImageBody, IMAGE_TYPES } from '~/utils/image-upload';
import type { PhotoSource } from '~/utils/resource-form';

/** A slow connection should not keep anyone from submitting */
const MAX_CAPTURE_TIME = 30_000;

/** Shown between the image and its button */
defineSlots<{ default?: () => any }>();
const props = defineProps<{
  resourceId: string;
  /** Where the image is sent to */
  uploadUrl: string;
  /** Its thumbnail is used while there is no uploaded one */
  videoId?: string;
  /** Models and maps can use an image of their 3D view */
  photoSource?: PhotoSource;
  /** The first image is taken when the form is sent */
  isNew?: boolean;
}>();

const thumbnail = defineModel<string | null>({ required: true });
const isUploading = defineModel<boolean>('uploading', { default: false });
/** While `takeFirstImage` is running */
const isCapturing = defineModel<boolean>('capturing', { default: false });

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

  if (isFromVideo.value) return 'Taken from the video';

  return props.isNew && props.photoSource ? 'Taken from the 3D view when you submit' : 'No thumbnail';
});

const save = async (file: File) => {
  const { fileName } = await $api<{ fileName: string }>(props.uploadUrl, { method: 'POST', body: createImageBody(file) });

  return fileName;
};

const send = async (file: File) => {
  try {
    thumbnail.value = await save(file);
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

const { captureModel } = useModelFiles(() => props.photoSource!.url);
const { captureMap } = useMapScene(() => ({ source: props.photoSource!.url }));
const isViewOpen = ref(false);

/** From 0 to 1, null while nobody knows how long it takes */
const captureProgress = ref<number | null>(null);
const captureStep = computed(() => {
  if (captureProgress.value === null) return `Loading your ${props.photoSource?.type}...`;

  return captureProgress.value < 1 ? `Loading the objects... ${Math.floor(captureProgress.value * 100)}%` : 'Saving the image...';
});

let capture: AbortController | undefined;
onScopeDispose(() => capture?.abort());

const getFirstImage = () => {
  const controller = new AbortController();
  const { signal } = controller;
  const timeout = setTimeout(() => controller.abort(), MAX_CAPTURE_TIME);
  capture = controller;

  const image = props.photoSource?.type === 'map' ? captureMap(signal, (progress) => (captureProgress.value = progress)) : captureModel();

  return Promise.race([image, whenAborted(signal)]).finally(() => clearTimeout(timeout));
};

/** For an upload without an image and video. Returns nothing if it doesn't work, which is no reason to refuse the upload. */
const takeFirstImage = async () => {
  if (!props.photoSource) return null;

  captureProgress.value = null;
  isCapturing.value = true;

  try {
    const image = await getFirstImage();

    return image ? await save(image) : null;
  } catch (err) {
    console.warn('Could not create a thumbnail', err);
    return null;
  } finally {
    isCapturing.value = false;
  }
};

defineExpose({ takeFirstImage });

const changeItems = computed(() => {
  const items: DropdownMenuItem[] = [{ label: 'Upload an image', icon: 'fas:cloud-arrow-up', onSelect: () => fileInput.value?.click() }];

  if (props.photoSource) items.push({ label: 'Take from the 3D view', icon: 'fas:camera', onSelect: () => (isViewOpen.value = true) });

  if (thumbnail.value) items.push({ label: 'Remove the image', icon: 'fas:trash', onSelect: () => (thumbnail.value = null) });

  return items;
});

const uploadPhoto = async (photo: File) => {
  await upload(photo);
  isViewOpen.value = false;
};

onMounted(() => {
  // The error can come before the page is ready
  if (previewImage.value?.complete && !previewImage.value.naturalWidth) brokenUrl.value = previewUrl.value;
});

const { isOverDropZone } = useDropZone(dropZone, { onDrop: (files) => upload(files?.[0]) });
</script>
<template>
  <div class="flex flex-col gap-3">
    <div
      ref="dropZone"
      class="relative grid aspect-video w-full place-items-center overflow-hidden rounded-lg bg-elevated"
      :class="[isShown ? 'ring ring-default' : 'border border-dashed border-accented', { 'ring-2 ring-primary': isOverDropZone }]"
    >
      <img v-if="isShown" ref="previewImage" :key="previewUrl" :src="previewUrl" alt="Current thumbnail" class="absolute inset-0 size-full object-cover" @error="brokenUrl = previewUrl" />
      <div v-else-if="!isCapturing" class="flex flex-col items-center gap-1 px-4 text-center text-xs text-muted">
        <UIcon :name="isBroken ? 'fas:image-slash' : 'fas:image'" class="mb-1 size-6" />
        <p>{{ emptyText }}</p>
        <button v-if="isFromVideo && !canLoadVideoPreview" type="button" class="font-medium text-toned underline transition-colors hover:text-highlighted" @click="isVideoPreviewShown = true">
          Load preview from YouTube
        </button>
      </div>

      <span v-if="isShown && isFromVideo" class="absolute top-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">From the video</span>

      <span v-if="isUploading || isCapturing" class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-xs text-white">
        <UIcon name="fas:spinner-third" class="size-6 animate-spin" />
        <template v-if="isCapturing">Taking an image from the 3D view...</template>
      </span>
    </div>

    <slot />

    <UDropdownMenu :items="changeItems" :content="{ align: 'center' }">
      <UButton :label="thumbnail ? 'Change image' : 'Add an image'" icon="fas:camera" color="neutral" block :disabled="isUploading || isCapturing" />
    </UDropdownMenu>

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

    <!-- Can't be closed, the form is sent right after it -->
    <UModal
      :open="isCapturing"
      title="Creating your thumbnail"
      description="Your upload is submitted right after. Please keep this page open."
      :dismissible="false"
      :close="false"
      :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
    >
      <template #body>
        <div class="flex items-center gap-4">
          <span class="grid size-12 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><UIcon name="fas:camera" class="size-5" /></span>
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <p class="text-sm text-muted tabular-nums">{{ captureStep }}</p>
            <UProgress :model-value="captureProgress" :max="1" aria-label="Creating the thumbnail" />
          </div>
        </div>
      </template>
      <template #footer>
        <UButton label="Continue without an image" color="neutral" variant="ghost" @click="capture?.abort()" />
      </template>
    </UModal>
  </div>
</template>
