<script lang="ts" setup>
import { usePendingUploads } from '~/composables/usePendingUploads';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Uploads', robots: 'noindex' });

const { $api } = useNuxtApp();
const toast = useToast();

const { data: uploads, error, refresh } = await usePendingUploads();

const reviewingId = ref<string>();
const rejected = ref<any>();

const review = async (upload: any, status: 'approved' | 'rejected') => {
  reviewingId.value = upload.id;

  try {
    await $api(`/upload/${upload.id}`, { method: 'PATCH', body: { status } });
    toast.add({ title: `${upload.name} ${status}`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not save your decision', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  reviewingId.value = undefined;
};

const reject = async () => {
  const upload = rejected.value;
  rejected.value = undefined;

  await review(upload, 'rejected');
};
</script>
<template>
  <PageAdminPanel title="Uploads">
    <p class="text-sm text-muted">New uploads stay hidden until they are approved. Open one to check it and to download the file.</p>

    <UEmpty
      v-if="error"
      icon="fas:triangle-exclamation"
      title="Could not load uploads"
      description="Something went wrong while loading. Please try again."
      :actions="[{ label: 'Try again', onClick: () => refresh() }]"
    />
    <UEmpty v-else-if="!uploads?.data.length" icon="fas:check" title="All done" description="There is nothing waiting for approval." />

    <template v-else>
      <ul class="flex flex-col gap-6">
        <li v-for="upload in uploads.data" :key="upload.id" class="flex flex-col gap-3">
          <ResourceCardHorizontal :res="upload" />
          <div class="flex justify-end gap-2">
            <UButton label="Reject" icon="fas:xmark" color="error" :disabled="!!reviewingId" :aria-label="`Reject ${upload.name}`" @click="rejected = upload" />
            <UButton label="Approve" icon="fas:check" variant="solid" :disabled="!!reviewingId" :aria-label="`Approve ${upload.name}`" @click="review(upload, 'approved')" />
          </div>
        </li>
      </ul>
      <p v-if="uploads.total > uploads.data.length" class="text-sm text-muted">Showing the oldest {{ uploads.data.length }} of {{ uploads.total }}.</p>
    </template>

    <UModal
      :open="!!rejected"
      :title="`Reject ${rejected?.name}?`"
      description="This deletes the upload and its files for good. The author is not notified."
      :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
      @update:open="rejected = undefined"
    >
      <template #footer>
        <UButton label="Cancel" color="neutral" variant="ghost" @click="rejected = undefined" />
        <UButton label="Reject and delete" color="error" variant="solid" @click="reject" />
      </template>
    </UModal>
  </PageAdminPanel>
</template>
