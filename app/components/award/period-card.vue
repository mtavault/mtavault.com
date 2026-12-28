<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import type { AwardFinal, AwardWinner } from '~/utils/award';

/** Everyone who won in the same month. There can be several winners, or none if it is hidden. */
defineProps<{
  winners: AwardWinner[];
  runnersUp: AwardWinner[];
  /** Awards without a date have none */
  label?: string;
  color: string | null;
  /** The award of the year that one of them won, by the id of the map */
  finals?: Record<string, AwardFinal>;
}>();

const { coverImage } = useBlurredCover();
</script>
<template>
  <article class="relative isolate flex h-full flex-col overflow-hidden rounded-lg border border-default bg-(--surface-solid) transition-colors hover:border-accented">
    <!-- Colored by its own cover, like the other cards -->
    <template v-if="winners[0]">
      <div class="absolute inset-0 -z-10 bg-cover bg-center" :style="{ backgroundImage: coverImage(winners[0].resource) }" />
      <div class="absolute inset-0 -z-10 bg-linear-to-b from-(--surface-solid)/70 to-(--surface-solid)/82" />
    </template>

    <div v-if="winners.length" class="grid gap-1 p-1" :class="{ 'grid-cols-2': winners.length > 1 }">
      <AwardWinner
        v-for="({ resource }, index) in winners"
        :key="resource.id"
        :resource="resource"
        :is-shared="winners.length > 1"
        :label="index === winners.length - 1 ? label : undefined"
        :color="color"
        :final="finals?.[resource.id]"
      />
    </div>
    <div v-else class="relative m-1 flex aspect-video items-center justify-center rounded-lg bg-muted text-sm text-muted">
      The winner is no longer available
      <AwardPeriodBadge v-if="label" :label="label" :color="color" class="absolute right-2 bottom-2" />
    </div>

    <ul v-if="runnersUp.length" class="mx-1 flex flex-col border-t border-default py-1">
      <li v-for="{ place, resource } in runnersUp" :key="resource.id"><AwardRunnerUp :resource="resource" :place="place" /></li>
    </ul>
  </article>
</template>
