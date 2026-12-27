<script lang="ts" setup>
import type { FormError } from '@nuxt/ui';
import { useFileUpload } from '~/composables/useFileUpload';
import { isValidVersion, suggestVersion, MAX_VERSION_NOTES } from '~/utils/version';
import { checkUploadFile } from '~/utils/zip';

const props = defineProps<{ resource: any }>();
const emit = defineEmits<{ uploaded: [] }>();

const isOpen = defineModel<boolean>('open', { required: true });

const toast = useToast();
const { upload, cancel, progress, isUploading } = useFileUpload();

const form = ref({ file: null as File | null, number: '', description: '' });
const error = ref<string>();

watch(isOpen, (open) => {
  if (!open) return;

  form.value = { file: null, number: suggestVersion(props.resource.versions), description: '' };
  error.value = undefined;
});

watch(
  () => form.value.file,
  () => {
    error.value = undefined;
  },
);

const validate = () => {
  const errors: FormError[] = [];
  const number = form.value.number.trim();

  if (!form.value.file) errors.push({ name: 'file', message: 'Choose the new .zip file' });
  if (!isValidVersion(number)) errors.push({ name: 'number', message: 'Use numbers and dots, like 1.0.1' });
  else if (props.resource.versions.some((version: { number: string }) => version.number === number)) errors.push({ name: 'number', message: `Version ${number} already exists` });

  return errors;
};

const send = async () => {
  const { file, number, description } = form.value;
  if (!file || isUploading.value) return;

  error.value = undefined;

  try {
    await checkUploadFile(file, props.resource.type);

    const result = await upload<{ number: string }>(`/resource/${props.resource.id}/versions`, file, { number: number.trim(), description });
    if (!result) return;

    isOpen.value = false;
    toast.add({ title: `Version ${result.number} is online`, icon: 'fas:check', color: 'success' });
    emit('uploaded');
  } catch (err: any) {
    error.value = err.message;
  }
};
</script>
<template>
  <UModal
    v-model:open="isOpen"
    title="Upload new version"
    description="It replaces the current download. Older versions stay available."
    :dismissible="!isUploading"
    :close="!isUploading"
    :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
  >
    <template #body>
      <UForm id="upload-version" :state="form" :validate="validate" :validate-on="['input']" :disabled="isUploading" class="flex flex-col gap-6" @submit="send">
        <UFormField label="File" name="file" required>
          <UFileUpload v-model="form.file" icon="fas:cloud-arrow-up" label="Drop your .zip here or click to choose it" description="Up to 100 MB" layout="list" class="w-full" />
        </UFormField>

        <UFormField label="Version" name="number" required>
          <UInput v-model="form.number" placeholder="1.0.1" size="lg" class="w-full" />
        </UFormField>

        <UFormField label="What changed" name="description">
          <UTextarea v-model="form.description" :maxlength="MAX_VERSION_NOTES" :rows="4" class="w-full" />
        </UFormField>

        <div v-if="isUploading" class="flex flex-col gap-2">
          <UProgress :model-value="progress" aria-label="Uploading the new version" />
          <span class="text-sm text-muted tabular-nums" role="status">{{ progress < 100 ? `${progress}% uploaded` : `Reading your ${resource.type}...` }}</span>
        </div>

        <UAlert v-if="error" color="error" variant="soft" icon="fas:triangle-exclamation" title="This version could not be uploaded" :description="error" role="alert" />
      </UForm>
    </template>

    <template #footer>
      <UButton label="Cancel" color="neutral" variant="ghost" @click="isUploading ? cancel() : (isOpen = false)" />
      <UButton type="submit" form="upload-version" label="Upload" icon="fas:cloud-arrow-up" variant="solid" :loading="isUploading" />
    </template>
  </UModal>
</template>
