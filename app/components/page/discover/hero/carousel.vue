<script lang="ts" setup>
import { formatPeriod, getAwardLink, isBrightColor, type LatestAward } from '~/utils/award';

defineProps<{
  /** With an award it is shown as its winner, the others are featured */
  items: { resource: any; award?: LatestAward | null }[];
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
      class="rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
      :ui="{
        viewport: 'rounded-lg',
        container: 'ms-0',
        item: 'ps-0',
        arrows: 'max-sm:hidden',
        prev: 'z-40 start-auto end-15 sm:start-auto sm:end-15 top-auto bottom-4 translate-y-0',
        next: 'z-40 end-4 sm:end-4 top-auto bottom-4 translate-y-0',
      }"
      @select="current = $event"
    >
      <!-- The others are only transparent, their links could still be focused -->
      <ResourceCardVerticalSimple :res="item.resource" :is-first="index === 0" :inert="index !== current">
        <template v-if="!item.award" #badges>
          <span class="inline-flex items-center gap-1.5 rounded-md bg-primary px-2 py-1 text-xs font-medium text-white">
            <UIcon name="fas:star" class="size-3" />
            Featured
          </span>
        </template>

        <template v-if="item.award" #above-title>
          <!-- The card is a link as well, but to the map -->
          <NuxtLink
            :to="getAwardLink(item.award)"
            class="relative z-40 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold shadow-lg shadow-black/40 transition hover:brightness-110 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-sm"
            :class="isBrightColor(item.award.color) ? 'text-black' : 'text-white'"
            :style="{ backgroundColor: item.award.color || 'var(--ui-primary)' }"
            :title="`All winners of ${item.award.name}`"
          >
            <UIcon :name="item.award.icon ?? 'fas:trophy'" class="size-3 sm:size-4" />
            {{ item.award.name }}
            <span class="font-medium">{{ formatPeriod(item.award.period) }}</span>
          </NuxtLink>
        </template>
      </ResourceCardVerticalSimple>
    </UCarousel>

    <div v-if="items.length > 1" ref="thumbnails" class="relative flex gap-2 overflow-x-auto [scrollbar-width:none]">
      <button
        v-for="(item, index) in items"
        :key="item.resource.id"
        type="button"
        class="relative aspect-video max-w-48 min-w-14 flex-1 overflow-hidden rounded-lg transition-opacity focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        :class="index === current ? 'opacity-100' : 'opacity-45 hover:opacity-80 focus-visible:opacity-80'"
        :aria-label="`Show ${item.resource.name}`"
        :aria-current="index === current"
        :title="item.resource.name"
        @click="carousel?.emblaApi?.scrollTo(index)"
      >
        <ResourceThumbnail :resource="item.resource" :width="240" alt="" class="size-full object-cover" />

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
