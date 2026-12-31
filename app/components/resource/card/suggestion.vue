<script lang="ts" setup>
import { formatAge } from '~/utils/format';
import type { VariantType } from '~/utils/resource';
import type { ThumbnailSource } from '~/utils/thumbnail';

const props = defineProps<{
  res: ThumbnailSource & {
    sfu: string;
    type: VariantType;
    name: string;
    authors: any[];
    views: number;
    createdAt: string;
    difficulty?: string;
    previewUrl: string | null;
    previewUrlAlt: string | null;
  };
}>();

const wrapper = useTemplateRef('wrapper');
const isHovered = useElementHover(wrapper);

const views = computed(() => {
  const count = props.res.views || 0;

  return `${Intl.NumberFormat('en-US', { notation: 'compact' }).format(count)} ${count === 1 ? 'view' : 'views'}`;
});
</script>
<template>
  <article ref="wrapper" class="group relative isolate flex gap-2.5">
    <!-- Link Overlay -->
    <ResourceLink :id="res.sfu" :type="res.type" :aria-label="res.name" :title="res.name" class="absolute -inset-1.5 z-10 rounded-xl transition-colors hover:bg-elevated/50" />

    <div class="relative aspect-video w-[45%] max-w-42 shrink-0 self-start overflow-hidden rounded-lg">
      <ResourceThumbnail :resource="res" class="size-full object-cover" width="336" height="189" loading="lazy" alt="" />
      <Transition name="fade">
        <ResourcePreview v-if="res.previewUrl && isHovered" :src="res.previewUrl" :image="res.previewUrlAlt!" class="absolute inset-0 size-full object-cover" />
      </Transition>

      <ResourceDifficultyBadge :difficulty="res.difficulty" small class="absolute right-1 bottom-1" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <div class="line-clamp-2 text-sm leading-snug font-semibold wrap-break-word text-highlighted">{{ res.name }}</div>

      <div class="text-xs text-muted">
        <div v-if="res.authors.length" class="truncate">by <ResourceAuthorList :authors="res.authors" plain /></div>

        <div class="truncate">
          {{ views }} • <time :datetime="res.createdAt">{{ formatAge(res.createdAt) }}</time>
        </div>
      </div>
    </div>
  </article>
</template>
