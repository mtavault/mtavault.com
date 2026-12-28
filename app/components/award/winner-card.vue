<script lang="ts" setup>
import type { AwardLook, AwardWinner } from '~/utils/award';

defineProps<{
  resource: AwardWinner['resource'];
  /** When it won */
  label?: string;
  /** Makes it the big card for the best of the year */
  final?: AwardLook;
}>();
</script>
<template>
  <article class="group relative isolate flex flex-col overflow-hidden rounded-lg border border-default bg-(--surface-solid) transition-colors hover:border-accented" :class="{ 'sm:flex-row': final }">
    <div class="relative aspect-video shrink-0 overflow-hidden" :class="{ 'sm:w-1/2': final }">
      <!-- The zoom needs its own element, the thumbnail is already scaled -->
      <div class="size-full transition-transform duration-500 group-hover:scale-105">
        <ResourceThumbnail :resource="resource" :width="final ? 960 : 450" alt="" class="size-full object-cover" />
      </div>
      <ResourceDifficultyBadge :difficulty="resource.difficulty" class="absolute top-2 left-2 z-10" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1.5 p-4" :class="{ 'justify-center sm:gap-3 sm:p-8': final }">
      <div v-if="final" class="flex"><AwardBadge :award="final" :period="label" /></div>
      <p v-else-if="label" class="text-sm font-medium text-primary">{{ label }}</p>

      <h3 class="leading-tight font-semibold wrap-anywhere text-highlighted" :class="final ? 'text-xl! sm:text-3xl!' : 'text-lg!'">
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
