<script lang="ts" setup>
import { useAuthorRequests } from '~/composables/useAuthorRequests';
import { useCommentReports } from '~/composables/useCommentReports';
import { usePendingUploads } from '~/composables/usePendingUploads';
import { useReports } from '~/composables/useReports';
import { getRecentErrors, useSystemHealth } from '~/composables/useSystemHealth';
import { getActiveVisitors, useUnusualVisitors } from '~/composables/useUnusualVisitors';
import { getSystemProblems } from '~/utils/system';

const props = defineProps<{
  canReviewUploads: boolean;
  canReviewComments: boolean;
  canReviewAuthors: boolean;
  canBlockVisitors: boolean;
  canSeeSystem: boolean;
}>();

const DAY = 24 * 60 * 60 * 1000;
const MAX_WAITING_DAYS = 7;

const [uploads, reports, comments, requests, visitors] = await Promise.all([
  props.canReviewUploads ? usePendingUploads() : undefined,
  props.canReviewUploads ? useReports() : undefined,
  props.canReviewComments ? useCommentReports() : undefined,
  props.canReviewAuthors ? useAuthorRequests() : undefined,
  props.canBlockVisitors ? useUnusualVisitors() : undefined,
]);

// Shown as soon as the checks are done
const health = props.canSeeSystem ? useSystemHealth().data : undefined;
const problems = computed(() => getSystemProblems(health?.value));
const errorCount = computed(() => (health?.value ? getRecentErrors(health.value).length : 0));

const getWarning = (since?: string | null) => {
  if (!since) return undefined;

  const days = Math.floor((Date.now() - new Date(since).getTime()) / DAY);

  return days > MAX_WAITING_DAYS ? `Waiting for ${days} days` : undefined;
};

const getOldest = (reported?: { reports: { createdAt: string }[] }[]) => reported?.flatMap(({ reports }) => reports.map((report) => report.createdAt)).sort()[0];

const oldestReport = computed(() => getOldest(reports?.data.value));
const oldestCommentReport = computed(() => getOldest(comments?.data.value));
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
      <li v-if="comments">
        <PageAdminCountRow to="/admin/comments" icon="fas:comments" label="Reported comments" :count="comments.data.value?.length" :warning="getWarning(oldestCommentReport)" />
      </li>
      <li v-if="requests">
        <PageAdminCountRow to="/admin/authors" icon="fas:user-pen" label="Author requests" :count="requests.data.value?.length" :warning="getWarning(oldestRequest)" />
      </li>
      <li v-if="visitors">
        <PageAdminCountRow to="/admin/abuse" icon="fas:ban" label="Visitors with unusual activity" :count="visitors.data.value && getActiveVisitors(visitors.data.value).length" />
      </li>
      <!-- Only if something is wrong -->
      <li v-for="problem in problems" :key="problem.id">
        <PageAdminCountRow to="/admin/system" icon="fas:triangle-exclamation" :label="problem.problem" :count="null" />
      </li>
      <li v-if="errorCount">
        <PageAdminCountRow to="/admin/system" icon="fas:bug" label="Errors in the last 24 hours" :count="errorCount" />
      </li>
    </ul>
  </UPageCard>
</template>
