<script lang="ts" setup>
defineProps<{
  items: any[];
}>();

const emit = defineEmits<{
  select: [index: number];
}>();
</script>
<template>
  <UCarousel
    :items="items"
    v-slot="{ item }"
    arrows
    dots
    class-names
    :autoplay="{ delay: 10000 }"
    :ui="{ viewport: 'rounded-lg', item: `transition-[filter] [&:not(.is-snapped)]:brightness-50  basis-[85%] md:basis-[70%]!`, prev: 'z-60 sm:start-4', next: 'z-60 sm:end-4' }"
    @select="emit('select', $event)"
  >
    <ResourceCardVerticalSimple :res="item" :key="item.id" />
  </UCarousel>
</template>
