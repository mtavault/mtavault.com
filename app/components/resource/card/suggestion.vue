<script lang="ts" setup>
import { formatAge } from '~/utils/format';
import { difficultyColors, type VariantType } from '~/utils/resource';

const props = defineProps<{
  res: { id: string; sfu: string; type: VariantType; name: string; authors: any[]; views: number; createdAt: string; difficulty?: string; videoID?: string | null; thumbnail?: string | null };
}>();

const wrapper = useTemplateRef('wrapper');
const isHovered = useElementHover(wrapper);
const difficultyColor = computed(() => difficultyColors[props.res.difficulty as keyof typeof difficultyColors]);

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
        <NuxtImg v-if="res.videoID && isHovered" :src="`/${res.id}/images/yt-preview.webp`" provider="cdn" alt="" class="absolute inset-0 size-full object-cover" />
      </Transition>

      <span
        v-if="difficultyColor"
        class="absolute right-1 bottom-1 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[0.65rem] leading-tight font-medium"
        :class="difficultyColor.text"
      >
        <span class="size-1.5 rounded-full" :class="difficultyColor.dot" />
        {{ difficulty[res.difficulty as keyof typeof difficulty] }}
      </span>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <div class="line-clamp-2 text-sm leading-snug font-semibold wrap-break-word text-highlighted">{{ res.name }}</div>

      <div class="text-xs text-muted">
        <div class="truncate">
          <template v-for="(author, index) in res.authors" :key="author.id">
            <template v-if="index">, </template>
            <ResourceAuthor :author="author" plain class="relative z-20" />
          </template>
        </div>

        <div class="truncate">
          {{ views }} • <time :datetime="res.createdAt">{{ formatAge(res.createdAt) }}</time>
        </div>
      </div>
    </div>
  </article>
</template>
