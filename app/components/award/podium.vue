<script lang="ts" setup>
import type { AwardLook, AwardWinner } from '~/utils/award';

defineProps<{
  /** Missing if the winner is hidden */
  winner?: AwardWinner;
  runnersUp: AwardWinner[];
  /** When they won */
  label?: string;
  /** Makes it the big one for the best of the year */
  final?: AwardLook;
}>();
</script>
<template>
  <div class="flex flex-col gap-2">
    <AwardWinnerCard v-if="winner" :resource="winner.resource" :label="label" :final="final" />
    <div v-else-if="final" class="flex"><AwardBadge :award="final" :period="label" /></div>
    <p v-else-if="label" class="text-sm font-medium text-primary">{{ label }}</p>

    <ul v-if="runnersUp.length" class="grid gap-2" :class="{ 'sm:grid-cols-2': final }">
      <li v-for="{ place, resource } in runnersUp" :key="resource.id" class="min-w-0">
        <AwardRunnerUp :resource="resource" :place="place" />
      </li>
    </ul>
  </div>
</template>
