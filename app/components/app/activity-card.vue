<script lang="ts" setup>
import type { ActivityMetric } from '~/utils/activity';

const props = defineProps<{
  since: string;
  /** In the order they are shown, the first one is selected */
  metrics: (ActivityMetric & { key: string; label: string })[];
}>();

const shownKey = ref(props.metrics[0]!.key);
const shown = computed(() => props.metrics.find((metric) => metric.key === shownKey.value) ?? props.metrics[0]!);

const tiles = computed(() => props.metrics.map((metric) => ({ ...metric, change: getChange(metric) })));

function getChange({ total, previous }: ActivityMetric) {
  if (!previous) return undefined;

  return Math.round(((total - previous) / previous) * 100);
}

const formatDay = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
</script>
<template>
  <UPageCard icon="fas:chart-column" title="Last 30 Days" :ui="{ container: '@container' }">
    <div class="flex flex-col gap-6">
      <div class="grid grid-cols-2 gap-3" :class="metrics.length === 4 ? '@lg:grid-cols-4' : '@lg:grid-cols-3 @3xl:grid-cols-5'" role="group" aria-label="Show in the chart">
        <button
          v-for="{ key, label, total, trackedSince, change } in tiles"
          :key="key"
          type="button"
          class="flex flex-col items-start rounded-lg px-3.5 py-3 text-left ring transition ring-inset"
          :class="shown.key === key ? 'raised bg-primary/15 ring-primary/50' : 'bg-elevated ring-default hover:bg-accented'"
          :aria-pressed="shown.key === key"
          @click="shownKey = key"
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
        <AppDayChart :label="shown.label" :values="shown.days" :since="since" />
        <slot :shown="shown.key" />
      </div>
    </div>
  </UPageCard>
</template>
