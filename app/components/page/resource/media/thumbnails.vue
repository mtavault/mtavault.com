<script lang="ts" setup>
const props = defineProps<{
  slides: { type: 'scene' | 'video' | 'image'; label: string; url?: string }[];
  /** Index of the shown slide */
  current: number;
  resource: any;
}>();
const emit = defineEmits<{ select: [index: number] }>();

const badges = {
  scene: { icon: 'fas:cube', label: '3D' },
  video: { icon: 'fas:play', label: 'Video' },
};

const getBadge = (type: 'scene' | 'video' | 'image') => (type === 'image' ? undefined : badges[type]);

const list = useTemplateRef('list');

// Only scrolls the list, scrollIntoView would also move the page
watch(
  () => props.current,
  (index) => {
    const thumbnail = list.value?.children[index] as HTMLElement | undefined;
    if (!list.value || !thumbnail) return;

    list.value.scrollTo({ left: thumbnail.offsetLeft - (list.value.clientWidth - thumbnail.clientWidth) / 2, behavior: 'smooth' });
  },
);
</script>
<template>
  <div class="flex items-center gap-2">
    <UButton icon="fas:arrow-left" color="neutral" variant="ghost" aria-label="Previous" :disabled="current === 0" class="shrink-0 max-sm:hidden" @click="emit('select', current - 1)" />

    <div ref="list" class="relative flex min-w-0 gap-2 overflow-x-auto [scrollbar-width:none]">
      <button
        v-for="(slide, index) in slides"
        :key="slide.url ?? slide.type"
        type="button"
        class="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-elevated transition-opacity focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:w-32"
        :class="index === current ? 'opacity-100' : 'opacity-50 hover:opacity-80 focus-visible:opacity-80'"
        :aria-label="`Show ${slide.label}`"
        :aria-current="index === current"
        @click="emit('select', index)"
      >
        <NuxtImg v-if="slide.url" :src="slide.url" provider="cdn" width="256" height="144" loading="lazy" alt="" class="size-full object-cover" />
        <PageResourceMediaVideoImage v-else-if="slide.type === 'video'" :resource-id="resource.id" :width="256" />
        <ResourceThumbnail v-else-if="resource.thumbnail" :resource="resource" :width="256" alt="" class="size-full object-cover" />

        <span v-if="getBadge(slide.type)" class="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 text-xs font-semibold text-white">
          <UIcon :name="getBadge(slide.type)!.icon" class="size-3.5" />
          {{ getBadge(slide.type)!.label }}
        </span>

        <span v-if="index === current" class="absolute inset-0 rounded-lg ring-2 ring-primary ring-inset" />
      </button>
    </div>

    <UButton icon="fas:arrow-right" color="neutral" variant="ghost" aria-label="Next" :disabled="current === slides.length - 1" class="shrink-0 max-sm:hidden" @click="emit('select', current + 1)" />
  </div>
</template>
