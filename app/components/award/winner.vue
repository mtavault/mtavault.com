<script lang="ts" setup>
import type { AwardFinal, AwardWinner } from '~/utils/award';

defineProps<{
  resource: AwardWinner['resource'] & { videoID?: string | null };
  /** Shares the card with another winner, so it has half of the width */
  isShared?: boolean;
  /** When it won, only on the last picture of a card */
  label?: string;
  color: string | null;
  /** The award of the year that it also won */
  final?: AwardFinal;
}>();

const wrapper = useTemplateRef('wrapper');
const isHovered = useElementHover(wrapper);
</script>
<template>
  <div ref="wrapper" class="relative flex min-w-0 flex-col">
    <!-- As high as a single one next to it -->
    <div class="relative overflow-hidden rounded-lg shadow-md shadow-(color:--ui-bg-muted)" :class="isShared ? 'aspect-22/25' : 'aspect-video'">
      <ResourceThumbnail :resource="resource" :width="450" loading="lazy" alt="" class="size-full object-cover" />
      <Transition v-if="resource.videoID" name="fade">
        <LazyResourcePreview v-if="isHovered" :id="resource.id" class="absolute inset-0 size-full object-cover" />
      </Transition>
      <ResourceDifficultyBadge :difficulty="resource.difficulty" class="absolute top-2 left-2 z-10" />
      <AwardFinalBadge v-if="final" :final="final" :is-small="isShared" class="absolute top-2 right-2" />
      <AwardPeriodBadge v-if="label" :label="label" :color="color" class="absolute right-2 bottom-2 z-10" />
    </div>

    <div class="flex min-w-0 flex-col gap-2 p-3">
      <h3 class="truncate text-lg! leading-tight font-semibold text-highlighted">
        <!-- The link covers the picture too -->
        <ResourceLink
          :id="resource.sfu"
          :type="resource.type"
          :title="resource.name"
          class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
        >
          {{ resource.name }}
        </ResourceLink>
      </h3>
      <!-- Half a card is too narrow for the pictures of the authors -->
      <p v-if="isShared && resource.authors.length" class="truncate text-sm text-muted">by <ResourceAuthorList :authors="resource.authors" plain /></p>
      <ResourceAuthorList v-else :authors="resource.authors" />
    </div>
  </div>
</template>
