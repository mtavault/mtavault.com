<script lang="ts" setup>
import { createImageBody } from '~/utils/image-upload';
import { MAX_GALLERY_IMAGES } from '~/utils/resource-form';

// Animations are not kept, so GIFs are not offered here
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const props = defineProps<{
  resourceId: string;
  /** Where the images are sent to */
  uploadUrl: string;
  /** Models can add images of their 3D view */
  modelFilesUrl?: string;
}>();

/** File names in the order they are shown */
const images = defineModel<string[]>({ required: true });
/** Can be one of the images, they are stored in the same place */
const thumbnail = defineModel<string | null>('thumbnail', { required: true });
const isUploading = defineModel<boolean>('uploading', { default: false });

const { $api } = useNuxtApp();
const toast = useToast();

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const dropZone = useTemplateRef<HTMLElement>('dropZone');

const isModelOpen = ref(false);
const isFull = computed(() => images.value.length >= MAX_GALLERY_IMAGES);

const addClass =
  'flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-accented bg-elevated text-xs font-medium text-muted outline-primary transition-colors hover:bg-accented hover:text-default focus-visible:outline-2 disabled:opacity-60';

const showError = (title: string, description?: string) => toast.add({ title, description, icon: 'fas:triangle-exclamation', color: 'error' });

const send = async (file: File) => {
  try {
    const { fileName } = await $api<{ fileName: string }>(props.uploadUrl, { method: 'POST', body: createImageBody(file) });
    images.value = [...images.value, fileName];
  } catch (err: any) {
    showError(`Could not add ${file.name}`, err?.data?.message ?? err?.message);
  }
};

const upload = async (files: File[]) => {
  if (!files.length || isUploading.value) return;

  const free = MAX_GALLERY_IMAGES - images.value.length;
  if (files.length > free) showError(`You can add up to ${MAX_GALLERY_IMAGES} images`, free > 0 ? `Only the first ${free} will be added.` : undefined);

  isUploading.value = true;

  // One after another, so they keep their order
  for (const file of files.slice(0, free)) {
    await send(file);
    // The new list only arrives with the next update
    await nextTick();
  }

  isUploading.value = false;
};

const onFilesPicked = () => {
  upload([...(fileInput.value?.files ?? [])]);

  // Allows to pick the same files again
  if (fileInput.value) fileInput.value.value = '';
};

const remove = (image: string) => {
  images.value = images.value.filter((other) => other !== image);
};

const move = (index: number, offset: number) => {
  const list = [...images.value];
  const [image] = list.splice(index, 1);
  list.splice(index + offset, 0, image!);
  images.value = list;
};

const { isOverDropZone } = useDropZone(dropZone, { multiple: true, onDrop: (files) => upload(files ?? []) });
</script>
<template>
  <div ref="dropZone" class="@container mt-2">
    <ul class="grid grid-cols-2 gap-2 @md:grid-cols-3 @2xl:grid-cols-4">
      <li v-for="(image, index) in images" :key="image" class="relative aspect-video overflow-hidden rounded-lg bg-elevated ring ring-default">
        <NuxtImg :src="`/${resourceId}/content/${image}`" provider="cdn" width="400" :alt="`Image ${index + 1}`" class="size-full object-cover" />

        <span v-if="image === thumbnail" class="absolute top-1 left-1 rounded-md bg-primary px-1.5 py-0.5 text-xs font-medium text-white">Thumbnail</span>

        <div class="absolute inset-x-1 bottom-1 flex gap-1">
          <UButton
            icon="fas:arrow-left"
            size="xs"
            color="neutral"
            class="bg-black/70 hover:bg-black/90 disabled:bg-black/40"
            :disabled="index === 0"
            :aria-label="`Move image ${index + 1} to the front`"
            @click="move(index, -1)"
          />
          <UButton
            icon="fas:arrow-right"
            size="xs"
            color="neutral"
            class="bg-black/70 hover:bg-black/90 disabled:bg-black/40"
            :disabled="index === images.length - 1"
            :aria-label="`Move image ${index + 1} to the back`"
            @click="move(index, 1)"
          />
          <UTooltip v-if="image !== thumbnail" text="Use as thumbnail">
            <UButton icon="fas:image" size="xs" color="neutral" class="ms-auto bg-black/70 hover:bg-black/90" :aria-label="`Use image ${index + 1} as thumbnail`" @click="thumbnail = image" />
          </UTooltip>
          <UButton
            icon="fas:trash"
            size="xs"
            color="neutral"
            class="bg-black/70 hover:bg-black/90"
            :class="{ 'ms-auto': image === thumbnail }"
            :aria-label="`Remove image ${index + 1}`"
            @click="remove(image)"
          />
        </div>
      </li>

      <li v-if="!isFull">
        <button type="button" :class="[addClass, { 'ring-2 ring-primary': isOverDropZone }]" aria-label="Add images" :disabled="isUploading" @click="fileInput?.click()">
          <UIcon :name="isUploading ? 'fas:spinner-third' : 'fas:cloud-arrow-up'" class="size-5" :class="{ 'animate-spin': isUploading }" />
          Upload
        </button>
      </li>
      <li v-if="modelFilesUrl && !isFull">
        <button type="button" :class="addClass" aria-label="Take images from the 3D view" :disabled="isUploading" @click="isModelOpen = true">
          <UIcon name="fas:camera" class="size-5" />
          3D view
        </button>
      </li>
    </ul>

    <input ref="fileInput" type="file" :accept="TYPES.join()" multiple hidden @change="onFilesPicked" />

    <!-- Stays open, so several photos can be taken in a row -->
    <PageStudioFormModelPhoto
      v-if="modelFilesUrl"
      v-model:open="isModelOpen"
      :files-url="modelFilesUrl"
      title="Take from 3D view"
      description="Rotate the model to the desired position and add a photo. You can add several photos in a row."
      take-label="Add photo"
      close-label="Done"
      :note="`${images.length} / ${MAX_GALLERY_IMAGES} images`"
      :loading="isUploading"
      :disabled="isFull"
      @take="upload([$event])"
    />
  </div>
</template>
