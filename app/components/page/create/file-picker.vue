<script lang="ts" setup>
import { useResourceUpload, type ResourceUpload } from '~/composables/useResourceUpload';
import { typeIcons, type VariantType } from '~/utils/resource';
import { checkZip } from '~/utils/zip';

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const emit = defineEmits<{ uploaded: [upload: ResourceUpload] }>();

const type = defineModel<VariantType>('type', { required: true });

const { upload, cancel, progress, isUploading } = useResourceUpload();

const types = [
  { value: 'map', label: 'Map', description: 'For race, deathmatch and other gamemodes', icon: typeIcons.map },
  { value: 'resource', label: 'Resource', description: 'Scripts, tools and whole gamemodes', icon: typeIcons.resource },
  { value: 'model', label: 'Model', description: 'Vehicles, skins and objects', icon: typeIcons.model },
];
const fileHint = computed(() => (type.value === 'model' ? 'The .zip with your .dff and .txd files, up to 100 MB' : 'The .zip with your meta.xml, up to 100 MB'));

const file = ref<File | null>(null);
const error = ref<string>();

const send = async (value: File) => {
  if (!/\.zip$/i.test(value.name)) throw new Error(`Your ${type.value} has to be a .zip file.`);
  if (value.size > MAX_FILE_SIZE) throw new Error(`Your ${type.value} can be up to 100 MB.`);
  await checkZip(value, type.value);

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
      :disabled="isUploading"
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
      :description="fileHint"
      :preview="false"
      size="xl"
      class="w-full"
      :ui="{ base: 'min-h-72 bg-elevated hover:bg-accented transition-colors' }"
    />

    <PageCreateModelFolders v-if="type === 'model' && !isUploading" />

    <UAlert v-if="error" color="error" variant="soft" icon="fas:triangle-exclamation" :title="`This ${type} could not be uploaded`" :description="error" role="alert" />
  </div>
</template>
