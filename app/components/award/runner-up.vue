<script lang="ts" setup>
import { placeColors, placeLabels, type AwardWinner } from '~/utils/award';

defineProps<{
  resource: AwardWinner['resource'] & { videoID?: string | null };
  place: number;
  /** Has a big picture on wide screens, which fills the height that is left */
  isLarge?: boolean;
}>();

const card = useTemplateRef('card');
const isHovered = useElementHover(card);
</script>
<template>
  <article ref="card" class="relative isolate flex items-center gap-3 rounded-lg p-2 pr-3 transition-colors hover:bg-white/6" :class="{ 'xl:h-full xl:flex-col xl:items-stretch xl:pr-2': isLarge }">
    <!-- The picture must not make the card higher -->
    <div class="relative aspect-video h-11 shrink-0 overflow-hidden rounded-md" :class="{ 'xl:aspect-auto xl:h-auto xl:min-h-24 xl:flex-1': isLarge }">
      <ResourceThumbnail :resource="resource" :width="isLarge ? 450 : 160" loading="lazy" alt="" class="absolute inset-0 size-full object-cover" />
      <Transition v-if="resource.videoID" name="fade">
        <LazyResourcePreview v-if="isHovered" :id="resource.id" class="absolute inset-0 size-full object-cover" />
      </Transition>
    </div>

    <div class="flex min-w-0 flex-1 items-center gap-3" :class="{ 'xl:flex-none': isLarge }">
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
    </div>
  </article>
</template>
