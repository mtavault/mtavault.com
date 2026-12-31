<script lang="ts" setup>
const props = defineProps<{ resource: any; hasScene: boolean }>();
const emit = defineEmits<{ empty: [] }>();

type Slide = { type: 'scene' | 'video'; label: string } | { type: 'image'; label: string; url: string };

const slides = computed<Slide[]>(() => {
  const images: string[] = props.resource.galleryUrls ?? [];

  return [
    ...(props.hasScene ? [{ type: 'scene' as const, label: '3D view' }] : []),
    ...(props.resource.videoID ? [{ type: 'video' as const, label: 'Video' }] : []),
    ...images.map((url, index) => ({ type: 'image' as const, label: `Image ${index + 1}`, url })),
  ];
});

const carousel = useTemplateRef('carousel');
/** Index of the shown slide */
const current = ref(0);
const hasMultiple = computed(() => slides.value.length > 1);

const latestVersion = computed(() => props.resource.versions?.find((version: { isLatest: boolean }) => version.isLatest)?.number);

/** Dragging turns the model instead */
const canDrag = (_: unknown, event: MouseEvent | TouchEvent) => hasMultiple.value && slides.value[current.value]?.type === 'image' && event.target instanceof HTMLImageElement;
</script>
<template>
  <section v-if="slides.length" class="flex min-w-0 flex-col gap-3" aria-label="Media">
    <UCarousel
      ref="carousel"
      v-slot="{ item, index }"
      :items="slides"
      :arrows="hasMultiple"
      :watch-drag="canDrag"
      :prev="{ variant: 'solid' }"
      :next="{ variant: 'solid' }"
      aria-label="Media"
      class="rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
      :ui="{
        viewport: 'rounded-lg',
        container: 'ms-0',
        item: 'ps-0',
        arrows: 'max-sm:hidden',
        // Above the video
        prev: 'z-110 start-3 sm:start-3 bg-black/60 text-white hover:bg-black/80 disabled:hidden',
        next: 'z-110 end-3 sm:end-3 bg-black/60 text-white hover:bg-black/80 disabled:hidden',
      }"
      @select="current = $event"
    >
      <!-- The model stays loaded, so it keeps its position. The video is removed, it would keep playing otherwise. -->
      <div class="aspect-video w-full" :inert="index !== current">
        <LazyModelViewer v-if="item.type === 'scene'" :key="latestVersion" :files-url="`/resource/${resource.id}/files`" @empty="emit('empty')" />
        <template v-else-if="item.type === 'video'">
          <PageResourceVideo v-if="index === current" :resource-id="resource.id" :video-id="resource.videoID" />
          <PageResourceMediaVideoImage v-else :resource-id="resource.id" :width="1280" />
        </template>
        <NuxtImg
          v-else
          :src="item.url"
          provider="cdn"
          width="1280"
          quality="90"
          :loading="index === 0 ? 'eager' : 'lazy'"
          :alt="`${item.label} of ${resource.name}`"
          class="size-full rounded-lg bg-black/60 object-contain"
        />
      </div>
    </UCarousel>

    <PageResourceMediaThumbnails v-if="hasMultiple" :slides="slides" :current="current" :resource="resource" @select="carousel?.emblaApi?.scrollTo($event)" />
  </section>
</template>
