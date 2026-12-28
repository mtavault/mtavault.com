<script lang="ts" setup>
import type { AwardLook, AwardWinner } from '~/utils/award';

/** The big card for the best of the year */
defineProps<{
  resource: AwardWinner['resource'];
  /** When it won */
  label?: string;
  award: AwardLook;
}>();
</script>
<template>
  <article class="group relative isolate flex flex-col overflow-hidden rounded-lg border border-default bg-(--surface-solid) transition-colors hover:border-accented sm:flex-row">
    <div class="relative aspect-video shrink-0 overflow-hidden sm:w-1/2 xl:w-2/5">
      <!-- The zoom needs its own element, the thumbnail is already scaled -->
      <div class="size-full transition-transform duration-500 group-hover:scale-105">
        <ResourceThumbnail :resource="resource" :width="960" alt="" class="size-full object-cover" />
      </div>
      <ResourceDifficultyBadge :difficulty="resource.difficulty" class="absolute top-2 left-2 z-10" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-4 sm:gap-3 sm:p-8">
      <div class="flex"><AwardBadge :award="award" :period="label" /></div>

      <h3 class="text-xl! leading-tight font-semibold wrap-anywhere text-highlighted sm:text-3xl!">
        <!-- The link covers the whole card -->
        <ResourceLink
          :id="resource.sfu"
          :type="resource.type"
          class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
        >
          {{ resource.name }}
        </ResourceLink>
      </h3>
      <ResourceAuthorList :authors="resource.authors" />
    </div>
  </article>
</template>
