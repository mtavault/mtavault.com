<script lang="ts" setup>
import type { AwardLook, AwardWinner } from '~/utils/award';

defineProps<{
  /** Missing if the winner is hidden */
  winner?: AwardWinner;
  runnersUp: AwardWinner[];
  /** When they won */
  label?: string;
  color?: string | null;
  /** Makes it the big one for the best of the year */
  final?: AwardLook;
}>();
</script>
<template>
  <div class="flex flex-col gap-2">
    <template v-if="final">
      <AwardWinnerCard v-if="winner" :resource="winner.resource" :label="label" :award="final" />
      <div v-else class="flex"><AwardBadge :award="final" :period="label" /></div>
    </template>

    <template v-else>
      <ResourceCardVertical v-if="winner" :res="winner.resource">
        <template v-if="label" #badge><AwardMonthBadge :month="label" :color="color ?? null" /></template>
      </ResourceCardVertical>
      <div v-else-if="label" class="flex"><AwardMonthBadge :month="label" :color="color ?? null" /></div>
    </template>

    <ul v-if="runnersUp.length" class="grid gap-2" :class="{ 'sm:grid-cols-2': final }">
      <li v-for="{ place, resource } in runnersUp" :key="resource.id" class="min-w-0">
        <AwardRunnerUp :resource="resource" :place="place" />
      </li>
    </ul>
  </div>
</template>
