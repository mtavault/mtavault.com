<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import { formatAge } from '~/utils/format';

const props = defineProps<{
  res: any;
  /** Part of another card, which already has a border and a background */
  isFramed?: boolean;
  /** The picture has another shape than usual */
  pictureClass?: string;
  /** Of the link to its page */
  target?: string;
}>();

const { tintedCoverImage } = useBlurredCover();

const wrapper = useTemplateRef('wrapper');
const isHovered = useElementHover(wrapper);

const age = computed(() => formatAge(props.res.createdAt));
</script>
<template>
  <!-- Colored by its own cover, like the map page -->
  <article
    ref="wrapper"
    class="@container relative isolate flex min-w-0 flex-col overflow-hidden"
    :class="{ 'rounded-lg border border-default bg-(--surface-solid) bg-cover bg-center bg-origin-border transition-colors hover:border-accented': !isFramed }"
    :style="{ backgroundImage: isFramed ? undefined : tintedCoverImage(res) }"
  >
    <!-- Link Overlay -->
    <ResourceLink
      :id="res.sfu"
      :type="res.type"
      :aria-label="res.name"
      :title="res.name"
      :target="target"
      class="absolute inset-0 z-30 rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    />

    <!-- Fills the height that is left, next to higher cards. Only whole pixels for it and the text, Firefox cuts off a part of the last one inside of a carousel. -->
    <div class="relative grow overflow-hidden" :class="pictureClass ?? 'aspect-video h-[round(56.25cqw,1px)]'">
      <ResourceThumbnail :resource="res" :width="450" alt="" class="absolute inset-0 size-full object-cover" />
      <Transition name="fade">
        <ResourcePreview v-if="res.previewUrl && isHovered" :src="res.previewUrl" :image="res.previewUrlAlt" class="absolute inset-0 size-full object-cover" />
      </Transition>

      <ResourceDifficultyBadge :difficulty="res.difficulty" class="absolute top-2 left-2" />
      <div v-if="$slots.labels" class="absolute bottom-2 left-2 flex gap-1.5"><slot name="labels" /></div>
    </div>

    <div class="flex min-h-[round(up,6.25rem,1px)] flex-col gap-1.5 p-3">
      <h3 class="truncate text-base! leading-tight font-bold text-highlighted">{{ res.name }}</h3>

      <div class="h-6 @max-[17rem]:hidden"><ResourceAuthorList :authors="res.authors" /></div>
      <!-- Without space for the pictures of the authors -->
      <div class="flex h-6 items-center gap-1 text-xs text-muted @[17rem]:hidden">
        <div v-if="res.authors.length" class="truncate">by <ResourceAuthorList :authors="res.authors" plain class="relative z-40" /></div>
        <span v-if="res.authors.length" aria-hidden="true">•</span>
        <time class="shrink-0" :datetime="res.createdAt">{{ age }}</time>
      </div>

      <div class="flex items-center justify-between gap-2">
        <ResourceStats :res="res" />
        <time class="truncate text-xs text-muted @max-[17rem]:hidden" :datetime="res.createdAt">{{ age }}</time>
      </div>
    </div>
  </article>
</template>
