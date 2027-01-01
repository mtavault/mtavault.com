<script lang="ts" setup>
import type { Report } from '~/composables/useReports';
import { formatTimeAgo } from '~/utils/format';
import type { ReasonLook } from '~/utils/report';

defineProps<{
  reports: Report[];
  reasons: Record<string, ReasonLook>;
}>();
</script>
<template>
  <ul class="flex flex-col gap-4 border-t border-default pt-4">
    <li v-for="report in reports" :key="report.id" class="flex flex-col gap-2 text-sm">
      <div class="flex flex-wrap items-center gap-2 text-muted">
        <UBadge
          :label="reasons[report.reason]?.label"
          :icon="reasons[report.reason]?.icon"
          :color="reasons[report.reason]?.isUrgent ? 'error' : 'warning'"
          variant="soft"
          class="rounded-full px-2.5"
        />
        by
        <ResourceAuthor v-if="report.user" :author="{ name: report.user.displayName || report.user.username, username: report.user.username, avatarUrl: report.user.avatarUrl }" />
        <span v-else>Unknown user</span>
        <time :datetime="report.createdAt" :title="new Date(report.createdAt).toLocaleString('en-US')">{{ formatTimeAgo(report.createdAt) }}</time>
      </div>

      <p v-if="report.message" class="wrap-anywhere whitespace-pre-line text-toned">{{ report.message }}</p>
    </li>
  </ul>
</template>
