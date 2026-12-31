<script lang="ts" setup>
const props = defineProps<{ resource: any; hasScene: boolean }>();
const emit = defineEmits<{ empty: [] }>();

type Slide = { type: 'scene' | 'video'; label: string } | { type: 'image'; label: string; url: string };

/** Milliseconds, so the objects of a map are not loaded when someone only passes by */
const OPENING_DELAY = 500;

const isMap = computed(() => props.resource.type === 'map');

const slides = computed<Slide[]>(() => {
  const images: string[] = props.resource.galleryUrls ?? [];

  const scene = props.hasScene ? [{ type: 'scene' as const, label: '3D view' }] : [];
  const video = props.resource.videoID ? [{ type: 'video' as const, label: 'Video' }] : [];

  return [
    // The video shows how a map is played, but a model is best seen in 3D
    ...(isMap.value ? [...video, ...scene] : [...scene, ...video]),
    ...images.map((url, index) => ({ type: 'image' as const, label: `Image ${index + 1}`, url })),
  ];
});

const carousel = useTemplateRef('carousel');
/** Index of the shown slide */
const current = ref(0);
const isSceneCurrent = computed(() => slides.value[current.value]?.type === 'scene');
const isSceneOpened = ref(false);
const hasMultiple = computed(() => slides.value.length > 1);

const latestVersion = computed(() => props.resource.versions?.find((version: { isLatest: boolean }) => version.isLatest)?.number);

onMounted(() => {
  const open = (isCurrent: boolean) => {
    if (isCurrent) isSceneOpened.value = true;
  };

  watchDebounced(isSceneCurrent, open, { debounce: OPENING_DELAY, immediate: true });
});

/** Dragging turns the model instead */
const canDrag = (_: unknown, event: MouseEvent | TouchEvent) => hasMultiple.value && slides.value[current.value]?.type === 'image' && event.target instanceof HTMLImageElement;
</script>
<template>
  <section v-if="slides.length" class="flex min-w-0 flex-col gap-3" aria-label="Media">
    <UCarousel
      ref="carousel"
      v-slot="{ item, index }"
      :items="slides"
      :watch-drag="canDrag"
      aria-label="Media"
      class="rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
      :ui="{
        viewport: 'rounded-lg',
        container: 'ms-0',
        item: 'ps-0',
      }"
      @select="current = $event"
    >
      <!-- The model stays loaded, so it keeps its position. The video is removed, it would keep playing otherwise. -->
      <div class="aspect-video w-full" :inert="index !== current">
        <template v-if="item.type === 'scene' && isMap">
          <LazyMapViewer v-if="isSceneOpened" :active="index > 0" :key="latestVersion" :source="`/resource/${resource.id}`" :version="latestVersion" />
          <div v-else class="size-full rounded-lg bg-elevated" />
        </template>
        <LazyModelViewer v-else-if="item.type === 'scene'" :key="latestVersion" :source="`/resource/${resource.id}/files`" @empty="emit('empty')" />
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
