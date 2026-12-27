<script lang="ts" setup>
import { SHELF_ROW_SIZE } from '~/utils/discover';

const props = defineProps<{
  icon: string;
  title: string;
  items: any[];
  /** Another value makes the row start at the beginning again */
  listKey?: string;
  loading?: boolean;
}>();

defineSlots<{
  /** Next to the title */
  header(): any;
  /** On the right, next to the arrows */
  actions(): any;
  default(props: { item: any }): any;
}>();

const carousel = useTemplateRef('carousel');
const canScrollPrev = ref(false);
const canScrollNext = ref(props.items.length > SHELF_ROW_SIZE);

const updateArrows = () => {
  const api = carousel.value?.emblaApi;

  canScrollPrev.value = api?.canScrollPrev() ?? false;
  canScrollNext.value = api?.canScrollNext() ?? false;
};

const isCutOffHovered = ref(false);

const updateHovered = (event: MouseEvent) => {
  const item = (event.target as HTMLElement).closest('[data-slot="item"]');
  const viewport = item?.closest('[data-slot="viewport"]');

  isCutOffHovered.value = !!item && !!viewport && item.getBoundingClientRect().right > viewport.getBoundingClientRect().right;
};
</script>
<template>
  <!-- An opened card has to cover the next section -->
  <section class="relative flex flex-col gap-4 hover:z-10" :aria-label="title">
    <PageDiscoverSectionHeader :icon="icon" :title="title">
      <slot name="header" />

      <div class="ml-auto flex items-center gap-4">
        <slot name="actions" />

        <div v-if="canScrollPrev || canScrollNext" class="flex gap-1.5 max-sm:hidden">
          <UButton icon="fas:chevron-left" color="neutral" size="sm" class="rounded-full" aria-label="Previous" :disabled="!canScrollPrev" @click="carousel?.emblaApi?.scrollPrev()" />
          <UButton icon="fas:chevron-right" color="neutral" size="sm" class="rounded-full" aria-label="Next" :disabled="!canScrollNext" @click="carousel?.emblaApi?.scrollNext()" />
        </div>
      </div>
    </PageDiscoverSectionHeader>

    <!-- Only clipped sideways, opened cards are higher than the row -->
    <UCarousel
      ref="carousel"
      :key="listKey"
      v-slot="{ item }"
      :items="items"
      :aria-label="title"
      align="start"
      slides-to-scroll="auto"
      class="transition-opacity"
      :class="{ 'opacity-50': loading, 'shelf-fade': canScrollNext, 'shelf-fade-off': isCutOffHovered }"
      :ui="{ viewport: '-mx-4 overflow-x-clip overflow-y-visible px-4', container: 'items-stretch', item: 'basis-4/5 sm:basis-[45%] md:basis-[31%] lg:basis-[23.5%]' }"
      @select="updateArrows"
      @mouseover="updateHovered"
      @mouseleave="isCutOffHovered = false"
    >
      <slot :item="item" />
    </UCarousel>
  </section>
</template>
<style scoped>
/* Only registered colors can be animated */
@property --shelf-edge {
  syntax: '<color>';
  inherits: false;
  initial-value: transparent;
}

/* Fades out the card at the edge. The mask also cuts off above and below, so it needs room for the opened cards. */
@media (min-width: 40rem) {
  .shelf-fade :deep([data-slot='viewport']) {
    margin-block: -10rem -15rem;
    padding-block: 10rem 15rem;
    pointer-events: none;
    mask-image: linear-gradient(to right, black calc(100% - 5rem), var(--shelf-edge));
    transition: --shelf-edge 150ms;
  }

  /* The arrows would shine through the opened card */
  .shelf-fade-off :deep([data-slot='viewport']) {
    --shelf-edge: black;
  }

  .shelf-fade :deep([data-slot='item']) {
    pointer-events: auto;
  }
}
</style>
