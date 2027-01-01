<script lang="ts" setup>
import { useStudioPreview } from '~/composables/useStudioPreview';
import { getChange, labelMetrics, uploadMetrics } from '~/utils/activity';

const { activity, hasFailed, load } = useStudioPreview();

const metrics = computed(() => (activity.value ? labelMetrics(uploadMetrics, activity.value.metrics).map((metric) => ({ ...metric, change: getChange(metric) })) : []));

// Without uploads there is nothing to count
const isHidden = computed(() => (activity.value ? !activity.value.uploads : hasFailed.value));

// Only loaded for those who open the menu
onMounted(load);
</script>
<template>
  <section v-if="!isHidden" aria-label="Last 30 days" class="mb-2 border-b border-default pb-2">
    <p class="px-2.5 py-1.5 text-xs font-semibold text-muted">Last 30 days</p>

    <dl v-if="activity" class="grid grid-cols-2 gap-2">
      <div v-for="{ key, label, total, change } in metrics" :key="key" class="rounded-md bg-elevated px-2.5 py-2">
        <dt class="text-xs text-muted">{{ label }}</dt>
        <dd class="flex flex-wrap items-baseline gap-x-2">
          <span class="text-lg leading-tight font-semibold text-highlighted tabular-nums">{{ total.toLocaleString('en-US') }}</span>
          <span
            v-if="change !== undefined"
            class="flex items-center gap-1 text-xs font-medium tabular-nums"
            :class="change < 0 ? 'text-error' : change > 0 ? 'text-success' : 'text-muted'"
            title="Compared to the 30 days before"
          >
            <UIcon v-if="change" :name="change < 0 ? 'fas:arrow-down' : 'fas:arrow-up'" class="size-2.5" />
            {{ Math.abs(change).toLocaleString('en-US') }}%
          </span>
        </dd>
      </div>
    </dl>
    <div v-else class="grid grid-cols-2 gap-2">
      <USkeleton v-for="key in Object.keys(uploadMetrics)" :key="key" class="h-14 rounded-md" />
    </div>
  </section>
</template>
