<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import type { AwardFinal, AwardWinner } from '~/utils/award';

/** The big card, for the best of the year or the latest month */
defineProps<{
  /** Missing if the winner is hidden */
  resource?: AwardWinner['resource'] & { videoID?: string | null };
  runnersUp: AwardWinner[];
  /** When it won, with the name of the award if that's not the one of the page */
  label: string;
  color: string | null;
  /** The award of the year that it also won */
  final?: AwardFinal;
}>();

const { coverImage } = useBlurredCover();

const card = useTemplateRef('card');
const others = useTemplateRef('others');
const isCardHovered = useElementHover(card);
const isOtherHovered = useElementHover(others);

/** The other places are in the same card, but have their own pictures */
const isHovered = computed(() => isCardHovered.value && !isOtherHovered.value);
</script>
<template>
  <article ref="card" class="relative isolate flex flex-col overflow-hidden rounded-lg border border-default bg-(--surface-solid) transition-colors hover:border-accented md:flex-row">
    <template v-if="resource">
      <!-- Colored by its own cover, like the other cards -->
      <div class="absolute inset-0 -z-10 bg-cover bg-center" :style="{ backgroundImage: coverImage(resource) }" />
      <div class="absolute inset-0 -z-10 bg-linear-to-b from-(--surface-solid)/70 to-(--surface-solid)/82" />

      <div class="shrink-0 p-1 md:w-1/2 xl:w-2/5">
        <div class="relative aspect-video overflow-hidden rounded-lg shadow-md shadow-(color:--ui-bg-muted)">
          <ResourceThumbnail :resource="resource" :width="960" alt="" class="size-full object-cover" />
          <Transition v-if="resource.videoID" name="fade">
            <LazyResourcePreview v-if="isHovered" :id="resource.id" class="absolute inset-0 size-full object-cover" />
          </Transition>
          <ResourceDifficultyBadge :difficulty="resource.difficulty" class="absolute top-2 left-2 z-10" />
          <AwardFinalBadge v-if="final" :final="final" class="absolute top-2 right-2" />
          <AwardPeriodBadge :label="label" :color="color" class="absolute right-2 bottom-2 z-10" />
        </div>
      </div>
    </template>

    <div class="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-5">
      <div class="flex min-w-0 flex-col gap-2 px-2" :class="{ 'my-auto': !runnersUp.length }">
        <template v-if="resource">
          <h3 class="text-2xl! leading-tight font-bold wrap-anywhere text-highlighted sm:text-3xl!">
            <!-- The link covers the whole card, except for the other places -->
            <ResourceLink
              :id="resource.sfu"
              :type="resource.type"
              class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
            >
              {{ resource.name }}
            </ResourceLink>
          </h3>
          <p v-if="resource.authors.length" class="truncate text-muted">by <ResourceAuthorList :authors="resource.authors" plain /></p>
        </template>
        <template v-else>
          <div class="flex"><AwardPeriodBadge :label="label" :color="color" /></div>
          <p class="text-muted">The winner is no longer available</p>
        </template>
      </div>

      <!-- A single one is as big as two next to each other -->
      <ul
        v-if="runnersUp.length"
        ref="others"
        class="relative z-20 grid flex-1 content-start gap-1 border-t border-default pt-3 xl:content-stretch xl:border-0 xl:pt-0"
        :class="runnersUp.length > 2 ? 'xl:auto-cols-fr xl:grid-flow-col' : 'xl:grid-cols-2'"
      >
        <li v-for="{ place, resource: runnerUp } in runnersUp" :key="runnerUp.id" class="min-w-0"><AwardRunnerUp :resource="runnerUp" :place="place" is-large /></li>
      </ul>
    </div>
  </article>
</template>
