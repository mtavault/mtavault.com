<script lang="ts" setup>
import { placeColors, placeLabels, type AwardWinner } from '~/utils/award';

defineProps<{ resource: AwardWinner['resource']; place: number }>();
</script>
<template>
  <article class="relative isolate flex items-center gap-3 rounded-lg border border-default bg-(--surface-solid) p-2 pr-3 transition-colors hover:border-accented">
    <div class="aspect-video h-11 shrink-0 overflow-hidden rounded-md">
      <ResourceThumbnail :resource="resource" width="160" height="90" loading="lazy" alt="" class="size-full object-cover" />
    </div>

    <div class="min-w-0 flex-1 text-sm">
      <h4 class="truncate text-sm! font-medium text-highlighted">
        <!-- The link covers the whole row -->
        <ResourceLink
          :id="resource.sfu"
          :type="resource.type"
          :title="resource.name"
          class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
        >
          {{ resource.name }}
        </ResourceLink>
      </h4>
      <p v-if="resource.authors.length" class="truncate text-xs text-muted">by <ResourceAuthorList :authors="resource.authors" plain /></p>
    </div>

    <span class="shrink-0 text-sm font-semibold" :style="{ color: placeColors[place] }">{{ placeLabels[place] }}</span>
  </article>
</template>
