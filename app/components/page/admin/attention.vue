<script lang="ts" setup>
import { useAuthorRequests } from '~/composables/useAuthorRequests';
import { usePendingUploads } from '~/composables/usePendingUploads';

const props = defineProps<{
  canReviewUploads: boolean;
  canReviewAuthors: boolean;
}>();

const DAY = 24 * 60 * 60 * 1000;
const MAX_WAITING_DAYS = 7;

const [uploads, requests] = await Promise.all([props.canReviewUploads ? usePendingUploads() : undefined, props.canReviewAuthors ? useAuthorRequests() : undefined]);

const getWarning = (since?: string | null) => {
  if (!since) return undefined;

  const days = Math.floor((Date.now() - new Date(since).getTime()) / DAY);

  return days > MAX_WAITING_DAYS ? `Waiting for ${days} days` : undefined;
};

const oldestRequest = computed(() => requests?.data.value?.map((request) => request.requestedAt).sort()[0]);
</script>
<template>
  <UPageCard icon="fas:bell" title="Needs Attention">
    <ul class="-mx-2 flex flex-col">
      <li v-if="uploads">
        <PageAdminCountRow to="/admin/uploads" icon="fas:cloud-arrow-up" label="Uploads to review" :count="uploads.data.value?.total" :warning="getWarning(uploads.data.value?.waitingSince)" />
      </li>
      <li v-if="requests">
        <PageAdminCountRow to="/admin/authors" icon="fas:user-pen" label="Author requests" :count="requests.data.value?.length" :warning="getWarning(oldestRequest)" />
      </li>
    </ul>
  </UPageCard>
</template>
