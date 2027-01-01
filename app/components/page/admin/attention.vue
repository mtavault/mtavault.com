<script lang="ts" setup>
import { useAuthorRequests } from '~/composables/useAuthorRequests';
import { usePendingUploads } from '~/composables/usePendingUploads';
import { useReports } from '~/composables/useReports';
import { getActiveVisitors, useUnusualVisitors } from '~/composables/useUnusualVisitors';

const props = defineProps<{
  canReviewUploads: boolean;
  canReviewAuthors: boolean;
  canBlockVisitors: boolean;
}>();

const DAY = 24 * 60 * 60 * 1000;
const MAX_WAITING_DAYS = 7;

const [uploads, reports, requests, visitors] = await Promise.all([
  props.canReviewUploads ? usePendingUploads() : undefined,
  props.canReviewUploads ? useReports() : undefined,
  props.canReviewAuthors ? useAuthorRequests() : undefined,
  props.canBlockVisitors ? useUnusualVisitors() : undefined,
]);

const getWarning = (since?: string | null) => {
  if (!since) return undefined;

  const days = Math.floor((Date.now() - new Date(since).getTime()) / DAY);

  return days > MAX_WAITING_DAYS ? `Waiting for ${days} days` : undefined;
};

const oldestReport = computed(() => reports?.data.value?.flatMap((upload) => upload.reports.map((report) => report.createdAt)).sort()[0]);
const oldestRequest = computed(() => requests?.data.value?.map((request) => request.requestedAt).sort()[0]);
</script>
<template>
  <UPageCard icon="fas:bell" title="Needs Attention">
    <ul class="-mx-2 flex flex-col">
      <li v-if="uploads">
        <PageAdminCountRow to="/admin/uploads" icon="fas:cloud-arrow-up" label="Uploads to review" :count="uploads.data.value?.total" :warning="getWarning(uploads.data.value?.waitingSince)" />
      </li>
      <li v-if="reports">
        <PageAdminCountRow to="/admin/reports" icon="fas:flag" label="Reported uploads" :count="reports.data.value?.length" :warning="getWarning(oldestReport)" />
      </li>
      <li v-if="requests">
        <PageAdminCountRow to="/admin/authors" icon="fas:user-pen" label="Author requests" :count="requests.data.value?.length" :warning="getWarning(oldestRequest)" />
      </li>
      <li v-if="visitors">
        <PageAdminCountRow to="/admin/abuse" icon="fas:ban" label="Visitors with unusual activity" :count="visitors.data.value && getActiveVisitors(visitors.data.value).length" />
      </li>
    </ul>
  </UPageCard>
</template>
