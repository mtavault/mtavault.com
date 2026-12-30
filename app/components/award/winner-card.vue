<script lang="ts" setup>
import type { AwardFinal, AwardWinner } from '~/utils/award';

/** The big card, for the best of the year or the latest month. The other places are next to it. */
defineProps<{
  /** Missing if the winner is hidden */
  resource?: AwardWinner['resource'];
  runnersUp: AwardWinner[];
  /** When it won, with the name of the award if that's not the one of the page */
  label: string;
  color: string | null;
  /** The award of the year that it also won */
  final?: AwardFinal;
}>();
</script>
<template>
  <div class="flex flex-col gap-4 lg:flex-row">
    <!-- It is wider by the basis, so without a text below its picture it is as high as the others. Alone it has the whole width, where it would be too high. -->
    <ResourceCardVerticalSimple v-if="resource" :res="resource" :class="runnersUp.length ? 'lg:flex-[1_1_11rem]' : 'w-full lg:aspect-3/1!'">
      <template #above-title>
        <AwardPeriodBadge :label="label" :color="color" />
        <AwardFinalBadge v-if="final" :final="final" />
      </template>
    </ResourceCardVerticalSimple>
    <div
      v-else
      class="flex aspect-video flex-col items-center justify-center gap-3 rounded-lg border border-default bg-muted text-muted"
      :class="runnersUp.length ? 'lg:flex-[1_1_11rem]' : 'w-full lg:aspect-3/1'"
    >
      <AwardPeriodBadge :label="label" :color="color" />
      The winner is no longer available
    </div>

    <ul v-if="runnersUp.length" class="grid gap-4 sm:max-lg:grid-cols-2 lg:contents">
      <li v-for="{ place, resource: runnerUp } in runnersUp" :key="runnerUp.id" class="min-w-0 lg:flex-[1_1_0]">
        <ResourceCardVertical :res="runnerUp" class="h-full">
          <template #labels><AwardPlaceBadge :place="place" /></template>
        </ResourceCardVertical>
      </li>
    </ul>
  </div>
</template>
