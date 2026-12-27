<script lang="ts" setup>
import { resourceTypes, type VariantType } from '~/utils/resource';

type Metric = { total: number; previous: number | null; days: number[]; trackedSince?: string | null };
type MetricKey = 'views' | 'downloads' | 'uploads' | 'users' | 'comments';
type Activity = { since: string; uploadTypes: { type: VariantType; count: number }[]; metrics: Record<MetricKey, Metric> };

const labels: Record<MetricKey, string> = { views: 'Views', downloads: 'Downloads', uploads: 'New uploads', users: 'New users', comments: 'Comments' };

const { $api } = useNuxtApp();
const { data, error, refresh } = await useAsyncData('admin-activity', () => $api<Activity>('/admin/activity'));

const shown = ref<MetricKey>('views');

const tiles = computed(() => {
  const metrics = data.value?.metrics;
  if (!metrics) return [];

  return (Object.keys(labels) as MetricKey[]).map((key) => ({ key, label: labels[key], total: metrics[key].total, trackedSince: metrics[key].trackedSince, change: getChange(metrics[key]) }));
});

function getChange({ total, previous }: Metric) {
  if (!previous) return undefined;

  return Math.round(((total - previous) / previous) * 100);
}

const formatDay = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const uploadTypes = computed(() => data.value?.uploadTypes.map(({ type, count }) => `${count.toLocaleString('en-US')} ${count === 1 ? type : resourceTypes[type].toLowerCase()}`).join(', '));
</script>
<template>
  <UPageCard icon="fas:chart-column" title="Last 30 Days" :ui="{ container: '@container' }">
    <AppLoadError v-if="error" title="Could not load the activity" @retry="refresh()" />

    <div v-else-if="data" class="flex flex-col gap-6">
      <div class="-mx-2 grid grid-cols-2 gap-1 @lg:grid-cols-3 @3xl:grid-cols-5" role="group" aria-label="Show in the chart">
        <button
          v-for="{ key, label, total, trackedSince, change } in tiles"
          :key="key"
          type="button"
          class="flex flex-col items-start rounded-md px-3 py-2 text-left transition-colors hover:bg-accented"
          :class="{ 'bg-accented': shown === key }"
          :aria-pressed="shown === key"
          @click="shown = key"
        >
          <span class="text-sm text-muted">{{ label }}</span>
          <span class="flex flex-wrap items-baseline gap-x-2">
            <span class="text-xl font-semibold text-highlighted tabular-nums">{{ total.toLocaleString('en-US') }}</span>
            <span v-if="trackedSince" class="text-xs text-muted">since {{ formatDay(trackedSince) }}</span>
            <span
              v-else-if="change !== undefined"
              class="flex items-center gap-1 text-xs font-medium tabular-nums"
              :class="change < 0 ? 'text-error' : change > 0 ? 'text-success' : 'text-muted'"
              title="Compared to the 30 days before"
            >
              <UIcon v-if="change" :name="change < 0 ? 'fas:arrow-down' : 'fas:arrow-up'" class="size-2.5" />
              {{ Math.abs(change).toLocaleString('en-US') }}%
            </span>
          </span>
        </button>
      </div>

      <div class="flex flex-col gap-4">
        <PageAdminDayChart :label="labels[shown]" :values="data.metrics[shown].days" :since="data.since" />
        <p v-if="shown === 'uploads' && uploadTypes" class="text-sm text-muted">{{ uploadTypes }}</p>
      </div>
    </div>
  </UPageCard>
</template>
