<script lang="ts" setup>
import { useSystemHealth } from '~/composables/useSystemHealth';
import { formatTimeAgo } from '~/utils/format';
import { getJobChecks, getSystemChecks } from '~/utils/system';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'System', robots: 'noindex' });

const { $api } = useNuxtApp();
const toast = useToast();

const { data: health, error, status, refresh } = useSystemHealth();

const isClearing = ref(false);

const groups = computed(() =>
  health.value
    ? [
        { title: 'Services', icon: 'fas:server', checks: getSystemChecks(health.value) },
        { title: 'Background Jobs', icon: 'fas:clock', checks: getJobChecks(health.value) },
      ]
    : [],
);

const formatDateTime = (date: string) => new Date(date).toLocaleString('en-US');

const clearErrors = async () => {
  isClearing.value = true;

  try {
    await $api('/admin/health/errors', { method: 'DELETE' });
  } catch (err: any) {
    toast.add({ title: 'Could not clear the list', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isClearing.value = false;
};
</script>
<template>
  <AppDashboardPanel title="System">
    <template #actions>
      <UButton icon="fas:rotate-right" color="neutral" variant="ghost" aria-label="Refresh" :loading="!!health && status === 'pending'" @click="refresh()">
        <span class="max-sm:hidden">Refresh</span>
      </UButton>
    </template>

    <AppLoadError v-if="error" title="Could not load the system status" @retry="refresh()" />
    <p v-else-if="!health" class="flex items-center gap-2 text-sm text-muted"><UIcon name="fas:spinner" class="size-4 animate-spin" /> Checking...</p>

    <template v-else>
      <p class="text-sm text-muted">
        Services are checked at most once a minute. The API was started <time :datetime="health.startedAt" :title="formatDateTime(health.startedAt)">{{ formatTimeAgo(health.startedAt) }}</time>.
      </p>

      <UPageCard v-for="group in groups" :key="group.title" :icon="group.icon" :title="group.title" :ui="{ container: 'min-w-0' }">
        <ul class="flex flex-col divide-y divide-default">
          <li v-for="check in group.checks" :key="check.id"><PageAdminSystemCheck :check="check" /></li>
        </ul>
      </UPageCard>

      <UPageCard icon="fas:bug" title="Errors" :ui="{ container: 'min-w-0' }">
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="min-w-0 flex-1 basis-64 text-sm text-muted">Errors and warnings of the API since its last start. The server log remains complete if this list is cleared.</p>
            <UButton v-if="health.errors.length" label="Clear list" icon="fas:trash" color="neutral" size="sm" :loading="isClearing" @click="clearErrors" />
          </div>

          <UEmpty v-if="!health.errors.length" icon="fas:check" title="No errors" description="Errors and warnings will appear here." />

          <ul v-else class="flex flex-col divide-y divide-default">
            <li v-for="entry in health.errors" :key="entry.id" class="flex min-w-0 flex-col gap-1 py-2.5 text-sm">
              <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted tabular-nums">
                <UBadge :label="entry.level === 'error' ? 'Error' : 'Warning'" :color="entry.level" variant="soft" size="sm" />
                <span class="wrap-anywhere">{{ entry.source }}</span>
                <span aria-hidden="true">•</span>
                <time :datetime="entry.lastAt" :title="formatDateTime(entry.lastAt)">{{ formatTimeAgo(entry.lastAt) }}</time>
                <template v-if="entry.count > 1">
                  <span aria-hidden="true">•</span>
                  <span :title="`First on ${formatDateTime(entry.firstAt)}`">{{ entry.count.toLocaleString('en-US') }} times</span>
                </template>
              </p>
              <p class="wrap-anywhere text-highlighted">{{ entry.message }}</p>
              <details v-if="entry.stack" class="text-xs text-muted">
                <summary class="w-fit cursor-pointer hover:text-toned">Details</summary>
                <pre class="mt-2 max-h-64 overflow-auto rounded-md bg-muted p-3">{{ entry.stack }}</pre>
              </details>
            </li>
          </ul>
        </div>
      </UPageCard>
    </template>
  </AppDashboardPanel>
</template>
