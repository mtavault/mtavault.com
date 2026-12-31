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

/** Dragging moves by single cards, the arrows by as many as fit into the row */
const scrollPage = (direction: 1 | -1) => {
  const api = carousel.value?.emblaApi;
  const card = api?.slideNodes()[0];
  if (!api || !card) return;

  const visibleCards = Math.max(Math.floor(api.containerNode().offsetWidth / card.offsetWidth), 1);

  api.scrollTo(api.selectedScrollSnap() + direction * visibleCards);
};
</script>
<template>
  <section class="flex flex-col gap-4" :aria-label="title">
    <PageDiscoverSectionHeader :icon="icon" :title="title">
      <slot name="header" />

      <div class="ml-auto flex items-center gap-4">
        <slot name="actions" />

        <div v-if="canScrollPrev || canScrollNext" class="flex gap-1.5 max-sm:hidden">
          <UButton icon="fas:chevron-left" color="neutral" size="sm" class="rounded-full" aria-label="Previous" :disabled="!canScrollPrev" @click="scrollPage(-1)" />
          <UButton icon="fas:chevron-right" color="neutral" size="sm" class="rounded-full" aria-label="Next" :disabled="!canScrollNext" @click="scrollPage(1)" />
        </div>
      </div>
    </PageDiscoverSectionHeader>

    <!-- The heights of the cards are not whole pixels, without room around them their border is cut off -->
    <UCarousel
      ref="carousel"
      :key="listKey"
      v-slot="{ item }"
      :items="items"
      :aria-label="title"
      align="start"
      skip-snaps
      class="transition-opacity"
      :class="{ 'opacity-50': loading, 'shelf-fade': canScrollNext }"
      :ui="{ viewport: '-mx-4 -my-1 px-4 py-1', container: 'items-stretch', item: 'basis-4/5 sm:basis-[45%] md:basis-[31%] lg:basis-[23.5%]' }"
      @select="updateArrows"
    >
      <slot :item="item" />
    </UCarousel>
  </section>
</template>
<style scoped>
/* Fades out the card at the edge */
@media (min-width: 40rem) {
  .shelf-fade :deep([data-slot='viewport']) {
    mask-image: linear-gradient(to right, black calc(100% - 5rem), transparent);
  }
}
</style>
