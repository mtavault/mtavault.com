<script lang="ts" setup>
const MAX_ITEMS = 3;

/** `name` is used for screen readers, like "Show 4 more vehicles" */
const props = defineProps<{ items: string[]; name: string }>();

const showAll = ref(false);
const shownItems = computed(() => (showAll.value ? props.items : props.items.slice(0, MAX_ITEMS)));
const hiddenCount = computed(() => props.items.length - shownItems.value.length);
</script>
<template>
  {{ shownItems.join(', ') }}
  <UButton
    v-if="hiddenCount"
    :label="`+${hiddenCount}`"
    :aria-label="`Show ${hiddenCount} more ${name}`"
    color="neutral"
    size="xs"
    class="ml-0.5 rounded-full px-2 py-0 align-middle"
    @click="showAll = true"
  />
</template>
