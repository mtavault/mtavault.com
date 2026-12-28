<script lang="ts" setup>
import { formatPeriod, placeColors, placeLabels, type AwardLook } from '~/utils/award';

// The text stays white, not every color would be readable
const props = defineProps<{ award: AwardLook; period?: string | null; place?: number }>();

const runnerUpColor = computed(() => props.place && placeColors[props.place]);
</script>
<template>
  <span
    class="inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5 text-sm ring transition-colors ring-inset"
    :class="runnerUpColor ? 'bg-(--award-color)/8 font-medium text-toned ring-(--award-color)/25' : 'bg-(--award-color)/15 font-semibold text-highlighted ring-(--award-color)/40'"
    :style="{ '--award-color': runnerUpColor || award.color || 'var(--ui-primary)' }"
  >
    <UIcon v-if="award.icon" :name="award.icon" class="size-4 shrink-0 text-(--award-color)" />
    <span v-if="place && runnerUpColor" class="shrink-0 font-semibold text-(--award-color)">{{ placeLabels[place] }}</span>
    <span class="truncate">{{ award.name }}</span>
    <span v-if="period" class="shrink-0 font-medium" :class="runnerUpColor ? 'text-muted' : 'text-toned'">{{ formatPeriod(period) }}</span>
  </span>
</template>
