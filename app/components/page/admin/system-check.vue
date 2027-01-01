<script lang="ts" setup>
import type { SystemCheck } from '~/utils/system';

defineProps<{ check: SystemCheck }>();

const states = {
  ok: { label: 'OK', color: 'success' },
  problem: { label: 'Problem', color: 'error' },
  waiting: { label: 'Waiting', color: 'neutral' },
  off: { label: 'Off', color: 'neutral' },
} as const;
</script>
<template>
  <div class="flex items-center gap-3 py-2.5 text-sm">
    <UIcon :name="check.icon" class="size-4 shrink-0 text-muted" />
    <div class="min-w-0 flex-1">
      <p class="font-medium text-highlighted">{{ check.label }}</p>
      <p class="text-xs wrap-anywhere text-muted tabular-nums">{{ check.text }}</p>
    </div>
    <UBadge :label="states[check.status].label" :color="states[check.status].color" variant="soft" class="shrink-0 rounded-full px-2.5" />
  </div>
</template>
