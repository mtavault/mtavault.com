<script lang="ts" setup>
import { useResourceUpload, type ResourceUpload } from '~/composables/useResourceUpload';
import { typeIcons, type VariantType } from '~/utils/resource';
import { checkUploadFile } from '~/utils/zip';

const emit = defineEmits<{ uploaded: [upload: ResourceUpload] }>();

const type = defineModel<VariantType>('type', { required: true });

const { upload, cancel, progress, isUploading } = useResourceUpload();

const types = [
  { value: 'map', label: 'Map', description: 'For race, deathmatch and other gamemodes', icon: typeIcons.map },
  { value: 'model', label: 'Model', description: 'Vehicles, skins and objects', icon: typeIcons.model },
  { value: 'resource', label: 'Resource', description: 'Scripts, gamemodes, texture packs and more', icon: typeIcons.resource },
];
const fileHints: Record<VariantType, string> = {
  map: 'The .zip with your meta.xml, up to 100 MB',
  model: 'The .zip with your .dff and .txd files, up to 100 MB',
  resource: 'The .zip with your files, up to 100 MB. Scripts need a meta.xml.',
};

const isImporting = ref(false);
const file = ref<File | null>(null);
const error = ref<string>();

const send = async (value: File) => {
  await checkUploadFile(value, type.value);

  const result = await upload(value, type.value);
  if (result) emit('uploaded', result);
};

watch(type, () => {
  error.value = undefined;
});

watch(file, async (value) => {
  if (!value) return;

  error.value = undefined;

  try {
    await send(value);
  } catch (err: any) {
    error.value = err.message;
  }

  // Allows to pick the same file again
  file.value = null;
});
</script>
<template>
  <div class="flex flex-col gap-4">
    <URadioGroup
      v-model="type"
      :items="types"
      variant="card"
      indicator="hidden"
      :disabled="isUploading || isImporting"
      aria-label="What do you want to upload?"
      :ui="{ fieldset: 'grid gap-3 sm:grid-cols-3', item: 'bg-elevated' }"
    />

    <UPageCard v-if="isUploading" :title="file?.name" icon="fas:file-zipper" :ui="{ title: 'wrap-anywhere' }">
      <div class="flex flex-col gap-4">
        <UProgress :model-value="progress" :aria-label="`Uploading ${file?.name}`" />
        <div class="flex items-center justify-between gap-4 text-sm text-muted">
          <span class="tabular-nums" role="status">{{ progress < 100 ? `${progress}% uploaded` : `Reading your ${type}...` }}</span>
          <UButton label="Cancel" color="neutral" variant="ghost" @click="cancel" />
        </div>
      </div>
    </UPageCard>

    <!-- The extension is checked above, a wrong file would be ignored without a word otherwise -->
    <UFileUpload
      v-else
      v-model="file"
      icon="fas:cloud-arrow-up"
      :label="`Drop your ${type} here or click to choose it`"
      :description="fileHints[type]"
      :preview="false"
      size="xl"
      :disabled="isImporting"
      class="w-full"
      :ui="{ base: 'min-h-72 bg-elevated hover:bg-accented transition-colors' }"
    />

    <PageStudioUploadGithub v-if="type === 'resource' && !isUploading" v-model:busy="isImporting" @uploaded="emit('uploaded', $event)" />

    <PageStudioUploadModelFolders v-if="type === 'model' && !isUploading" />

    <UAlert v-if="error" color="error" variant="soft" icon="fas:triangle-exclamation" :title="`This ${type} could not be uploaded`" :description="error" role="alert" />
  </div>
</template>
