<script lang="ts" setup>
import type { AwardFinal, AwardWinner } from '~/utils/award';

defineProps<{
  resource: AwardWinner['resource'];
  /** Shares the card with another winner, so it has half of the width */
  isShared?: boolean;
  /** Awards without a date have none */
  label?: string;
  color: string | null;
  /** The award of the year that it also won */
  final?: AwardFinal;
}>();
</script>
<template>
  <!-- As high as a single one next to it -->
  <ResourceCardVertical :res="resource" is-framed :picture-class="isShared ? 'aspect-8/9' : undefined">
    <template v-if="label || final" #labels>
      <AwardPeriodBadge v-if="label" :label="label" :color="color" />
      <AwardFinalBadge v-if="final" :final="final" :is-small="isShared" />
    </template>
  </ResourceCardVertical>
</template>
