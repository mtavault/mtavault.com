<script lang="ts" setup>
defineProps<{
  items: any[];
}>();

/** Index of the shown item */
const current = defineModel<number>({ default: 0 });

const carousel = useTemplateRef('carousel');
const thumbnails = useTemplateRef('thumbnails');

// Pointer instead of mouse events, a tap would count as hovering until something else is tapped
const isHovered = ref(false);
const isFocused = ref(false);

// The bar has to wait until its end can be noticed
const isMounted = useMounted();
const isPaused = computed(() => !isMounted.value || isHovered.value || isFocused.value);

const onFocus = (event: FocusEvent) => {
  isFocused.value = (event.target as HTMLElement).matches(':focus-visible');
};

// Only scrolls the list, scrollIntoView would also move the page
watch(current, (index) => {
  const list = thumbnails.value;
  const thumbnail = list?.children[index] as HTMLElement | undefined;
  if (!list || !thumbnail) return;

  list.scrollTo({ left: thumbnail.offsetLeft - (list.clientWidth - thumbnail.clientWidth) / 2, behavior: 'smooth' });
});
</script>
<template>
  <section class="flex flex-col gap-3" aria-label="Featured" @pointerenter="isHovered = true" @pointerleave="isHovered = false" @focusin="onFocus" @focusout="isFocused = false">
    <UCarousel
      ref="carousel"
      v-slot="{ item, index }"
      :items="items"
      :arrows="items.length > 1"
      :prev="{ variant: 'soft', size: 'lg' }"
      :next="{ variant: 'soft', size: 'lg' }"
      aria-label="Featured"
      loop
      fade
      class="rounded-xl focus-visible:ring-2 focus-visible:ring-primary"
      :ui="{
        viewport: 'rounded-xl',
        container: 'ms-0',
        item: 'ps-0',
        arrows: 'max-sm:hidden',
        prev: 'z-40 start-auto end-15 sm:start-auto sm:end-15 top-auto bottom-4 translate-y-0',
        next: 'z-40 end-4 sm:end-4 top-auto bottom-4 translate-y-0',
      }"
      @select="current = $event"
    >
      <!-- The others are only transparent, their links could still be focused -->
      <ResourceCardVerticalSimple :res="item" :inert="index !== current">
        <template #badges>
          <span class="inline-flex items-center gap-1.5 rounded-md bg-primary px-2 py-1 text-xs font-medium text-white">
            <UIcon name="fas:star" class="size-3" />
            Featured
          </span>
        </template>
      </ResourceCardVerticalSimple>
    </UCarousel>

    <div v-if="items.length > 1" ref="thumbnails" class="relative flex gap-2 overflow-x-auto [scrollbar-width:none]">
      <button
        v-for="(item, index) in items"
        :key="item.id"
        type="button"
        class="relative aspect-video max-w-48 min-w-14 flex-1 overflow-hidden rounded-lg transition-opacity focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        :class="index === current ? 'opacity-100' : 'opacity-45 hover:opacity-80 focus-visible:opacity-80'"
        :aria-label="`Show ${item.name}`"
        :aria-current="index === current"
        :title="item.name"
        @click="carousel?.emblaApi?.scrollTo(index)"
      >
        <ResourceThumbnail :resource="item" :width="240" alt="" class="size-full object-cover" />

        <!-- Also the timer of the carousel, without the animation it doesn't move on by itself -->
        <span v-if="index === current" class="absolute inset-x-1.5 bottom-1.5 h-1 overflow-hidden rounded-full bg-black/60 motion-reduce:hidden sm:inset-x-2 sm:bottom-2">
          <span class="timer-bar block size-full rounded-full bg-primary" :style="{ animationPlayState: isPaused ? 'paused' : 'running' }" @animationend="carousel?.emblaApi?.scrollNext()" />
        </span>
      </button>
    </div>
  </section>
</template>
<style scoped>
.timer-bar {
  animation: timer-bar 10s linear both;
}

@keyframes timer-bar {
  from {
    transform: translateX(-100%);
  }
}
</style>
