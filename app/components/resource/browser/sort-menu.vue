<script lang="ts" setup>
const props = defineProps<{
  hasSearch: boolean;
  /** Uploads that are not online yet have no views */
  hidePopular?: boolean;
}>();

const sort = defineModel<string>({ required: true });

const popular = {
  label: 'Popular',
  icon: 'fas:fire',
  options: [
    { label: 'Today', value: 'popular-day' },
    { label: 'This week', value: 'popular-week' },
    { label: 'This month', value: 'popular-month' },
    { label: 'This year', value: 'popular-year' },
    { label: 'All time', value: 'popular' },
  ],
};

const options = computed(() => [
  ...(props.hasSearch ? [{ label: 'Best match', value: 'relevance' }] : []),
  { label: 'Latest', value: 'latest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Name', value: 'name' },
]);
</script>
<template>
  <AppSortMenu v-model="sort" :options="options" :group="hidePopular ? undefined : popular" />
</template>
