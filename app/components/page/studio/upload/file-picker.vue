<script lang="ts" setup>
import { useResourceUpload, type PickedFile, type ResourceUpload } from '~/composables/useResourceUpload';
import { typeIcons, typeLabels, type VariantType } from '~/utils/resource';
import { checkUploadFile, recognizeTypes } from '~/utils/zip';

const props = defineProps<{ /** Sent again right away, after its type was corrected */ retry?: PickedFile }>();
const emit = defineEmits<{ uploaded: [upload: ResourceUpload, file?: PickedFile] }>();

const { upload, cancel, progress, isUploading } = useResourceUpload();

const allTypes: VariantType[] = ['map', 'model', 'resource'];
const contents: Record<VariantType, string> = {
  map: 'A meta.xml and your .map file',
  model: 'Your .dff and .txd files',
  resource: 'Scripts with a meta.xml, or a texture pack without one',
};

const isImporting = ref(false);
const file = ref<File | null>(null);
const picked = shallowRef<PickedFile>();
/** Only for the rare zips that can't be read in the browser */
const unknownFile = shallowRef<File>();
const error = ref<string>();

const send = async (value: PickedFile) => {
  picked.value = value;
  unknownFile.value = undefined;
  error.value = undefined;

  try {
    await checkUploadFile(value.file, value.type);

    const result = await upload(value.file, value.type);
    if (result) emit('uploaded', result, value);
  } catch (err: any) {
    error.value = err.message;
  }
};

const start = async (value: File) => {
  error.value = undefined;
  unknownFile.value = undefined;

  try {
    const types = await recognizeTypes(value);

    if (types) await send({ file: value, type: types[0], types });
    else unknownFile.value = value;
  } catch (err: any) {
    error.value = err.message;
  }
};

watch(file, async (value) => {
  if (!value) return;

  await start(value);

  // Allows to pick the same file again
  file.value = null;
});

onMounted(() => {
  if (props.retry) send(props.retry);
});
</script>
<template>
  <div class="flex flex-col gap-4">
    <div>
      <h2 class="text-3xl! leading-tight font-bold text-highlighted">Upload your creation</h2>
      <p class="mt-1 text-muted">Drop your zip. We read it, recognize what it is and fill in what we can.</p>
    </div>

    <UPageCard v-if="isUploading && picked" :title="picked.file.name" :icon="typeIcons[picked.type]" :ui="{ title: 'wrap-anywhere' }">
      <div class="flex flex-col gap-4">
        <UProgress :model-value="progress" :aria-label="`Uploading ${picked.file.name}`" />
        <div class="flex items-center justify-between gap-4 text-sm text-muted">
          <span class="tabular-nums" role="status">{{ progress < 100 ? `${progress}% uploaded` : `Reading your ${picked.type}...` }}</span>
          <UButton label="Cancel" color="neutral" variant="ghost" @click="cancel" />
        </div>
      </div>
    </UPageCard>

    <!-- The extension is checked above, a wrong file would be ignored without a word otherwise -->
    <UFileUpload
      v-else
      v-model="file"
      label="Drop your .zip here"
      :preview="false"
      :disabled="isImporting"
      class="w-full"
      :ui="{
        base: 'min-h-72 rounded-2xl border-2 border-dashed border-primary/60 bg-primary/8 transition-colors hover:bg-primary/15 data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/20',
        label: 'text-xl font-semibold text-highlighted mt-4',
        actions: 'flex-col items-center gap-3 mt-3',
      }"
    >
      <template #leading>
        <span class="grid size-16 place-items-center rounded-2xl bg-primary text-white"><UIcon name="fas:cloud-arrow-up" class="size-7" /></span>
      </template>

      <!-- Only looks like a button, the whole area is one -->
      <template #actions>
        <span class="rounded-lg bg-primary px-5 py-2.5 font-medium text-white">Choose a file</span>
        <span class="text-sm text-muted">Up to 100 MB</span>
      </template>
    </UFileUpload>

    <UAlert v-if="error" color="error" variant="soft" icon="fas:triangle-exclamation" title="This file could not be uploaded" :description="error" role="alert" />

    <template v-if="!isUploading">
      <UPageCard v-if="unknownFile" title="What is in your zip?" description="It could not be recognized automatically.">
        <div class="flex flex-wrap gap-2" role="status">
          <UButton v-for="type in allTypes" :key="type" :label="typeLabels[type]" :icon="typeIcons[type]" color="neutral" size="lg" @click="send({ file: unknownFile, type, types: allTypes })" />
        </div>
      </UPageCard>

      <h3 class="mt-4 text-base! font-semibold text-highlighted">What has to be in the zip?</h3>

      <ul class="grid gap-4 sm:grid-cols-3">
        <li v-for="type in allTypes" :key="type" class="flex">
          <UPageCard :title="typeLabels[type]" :icon="typeIcons[type]" class="w-full">
            <p class="text-sm text-muted">{{ contents[type] }}</p>
          </UPageCard>
        </li>
      </ul>

      <PageStudioUploadGithub v-model:busy="isImporting" @uploaded="emit('uploaded', $event)" />

      <PageStudioUploadModelFolders />
    </template>
  </div>
</template>
