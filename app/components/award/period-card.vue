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

const { tintedCoverImage } = useBlurredCover();
</script>
<template>
  <!-- Colored by its own cover, like the other cards -->
  <article
    :style="{ backgroundImage: winners[0] && tintedCoverImage(winners[0].resource) }"
    class="relative isolate flex h-full flex-col overflow-hidden rounded-lg border border-default bg-(--surface-solid) bg-cover bg-center bg-origin-border transition-colors hover:border-accented"
  >
    <div v-if="winners.length" class="grid gap-px" :class="{ 'grid-cols-2': winners.length > 1 }">
      <AwardWinner v-for="{ resource } in winners" :key="resource.id" :resource="resource" :is-shared="winners.length > 1" :label="label" :color="color" :final="finals?.[resource.id]" />
    </div>
    <div v-else class="flex aspect-video flex-col items-center justify-center gap-2 bg-muted text-sm text-muted">
      <AwardPeriodBadge v-if="label" :label="label" :color="color" />
      The winner is no longer available
    </div>

    <ul v-if="runnersUp.length" class="flex flex-col border-t border-default p-1">
      <li v-for="{ place, resource } in runnersUp" :key="resource.id"><AwardRunnerUp :resource="resource" :place="place" /></li>
    </ul>
  </article>
</template>
