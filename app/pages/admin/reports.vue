<script lang="ts" setup>
import { useReports, type ReportedUpload } from '~/composables/useReports';
import { formatTimeAgo } from '~/utils/format';
import { reportReasons } from '~/utils/report';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Reports', robots: 'noindex' });

const { $api } = useNuxtApp();
const toast = useToast();

const { data: uploads, error, refresh } = await useReports();

const closingId = ref<string>();

const close = async ({ resource, reports }: ReportedUpload, status: 'resolved' | 'dismissed') => {
  closingId.value = resource.id;

  try {
    await $api('/report', { method: 'PATCH', body: { ids: reports.map((report) => report.id), status } });
    toast.add({ title: status === 'resolved' ? 'Marked as resolved' : 'Dismissed', description: resource.name, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not save your decision', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  closingId.value = undefined;
};
</script>
<template>
  <AppDashboardPanel title="Reports">
    <p class="text-sm text-muted">Edit an upload to hide or delete it, then mark its reports as resolved. Dismiss them if there is no violation.</p>

    <AppLoadError v-if="error" title="Could not load the reports" @retry="refresh()" />
    <UEmpty v-else-if="!uploads?.length" icon="fas:check" title="No open reports" description="New reports will appear here." />

    <ul v-else class="flex flex-col gap-4">
      <li v-for="upload in uploads" :key="upload.resource.id">
        <UPageCard>
          <div class="flex flex-col gap-4">
            <div class="-m-2 flex items-center gap-2 rounded-lg pr-2 transition-colors hover:bg-accented">
              <div class="min-w-0 flex-1">
                <ResourceCardCompact :res="upload.resource" />
              </div>
              <UBadge v-if="upload.isHidden" label="Hidden" icon="fas:eye-slash" color="neutral" variant="soft" size="sm" class="shrink-0 rounded-full px-2" />
              <UButton :to="`/studio/content/${upload.resource.id}`" icon="fas:pen" color="neutral" size="sm" title="Edit" :aria-label="`Edit ${upload.resource.name}`" />
            </div>

            <ul class="flex flex-col gap-4 border-t border-default pt-4">
              <li v-for="report in upload.reports" :key="report.id" class="flex flex-col gap-2 text-sm">
                <div class="flex flex-wrap items-center gap-2 text-muted">
                  <UBadge
                    :label="reportReasons[report.reason].label"
                    :icon="reportReasons[report.reason].icon"
                    :color="report.reason === 'malicious' ? 'error' : 'warning'"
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

            <div class="flex justify-end gap-2">
              <UButton label="Dismiss" icon="fas:xmark" color="neutral" :disabled="!!closingId" @click="close(upload, 'dismissed')" />
              <UButton label="Resolved" icon="fas:check" variant="solid" :disabled="!!closingId" @click="close(upload, 'resolved')" />
            </div>
          </div>
        </UPageCard>
      </li>
    </ul>
  </AppDashboardPanel>
</template>
