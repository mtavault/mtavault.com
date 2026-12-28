<script lang="ts" setup>
import { typeIcons, type VariantType } from '~/utils/resource';
import { SHELF_ROW_SIZE } from '~/utils/discover';

const props = defineProps<{
  type: VariantType;
  title: string;
  /** Trending only counts the views of the last month */
  popularBy: 'popular' | 'trending';
}>();

const { $api } = useNuxtApp();
const toast = useToast();

const sort = ref<'latest' | 'popular'>('latest');
const sortTabs = [
  { label: 'Latest', value: 'latest' },
  { label: props.popularBy === 'trending' ? 'Recently Popular' : 'Popular', value: 'popular' },
];

// Until the page is hydrated there is no indicator, the active tab has its own background then
const sortTabsUi = {
  indicator: 'bg-accented',
  trigger: 'data-[state=active]:text-highlighted in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:before:bg-accented',
};

const getShelf = (sortBy: string) => $api<any[]>(`resource/shelf/${sortBy}/${props.type}`);

const { data: latest } = await useAsyncData(`latest-${props.type}`, () => getShelf('latest'));
const { data: popular, error, execute: loadPopular } = useLazyAsyncData(`${props.popularBy}-${props.type}`, () => getShelf(props.popularBy), { immediate: false });

watch(sort, () => {
  if (sort.value === 'popular' && !popular.value) loadPopular();
});

watch(error, () => {
  if (!error.value) return;

  sort.value = 'latest';
  toast.add({ title: `Could not load popular ${props.title.toLowerCase()}`, description: 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
});

// The latest ones stay visible until the popular ones are loaded
const shownSort = computed(() => (sort.value === 'popular' && popular.value ? 'popular' : 'latest'));
const resources = computed(() => (shownSort.value === 'popular' ? popular.value : latest.value) ?? []);
const isFullRow = computed(() => resources.value.length >= SHELF_ROW_SIZE);
// Null is the card to share something, it fills up a short row
const items = computed(() => (isFullRow.value ? resources.value : [...resources.value, null]));

// The names of the same orders on the browse page
const searchSort = computed(() => {
  if (sort.value === 'latest') return 'latest';

  return props.popularBy === 'trending' ? 'popular-month' : 'popular';
});
</script>
<template>
  <PageDiscoverCardRow v-if="resources.length" :icon="typeIcons[type]" :title="title" :items="items" :list-key="shownSort" :loading="sort !== shownSort">
    <template #header>
      <!-- Sorting makes no difference if everything is visible anyway -->
      <UTabs v-if="resources.length > SHELF_ROW_SIZE" v-model="sort" :items="sortTabs" :content="false" color="neutral" size="sm" class="max-sm:order-last max-sm:w-full" :ui="sortTabsUi" />
    </template>

    <template #actions>
      <UButton
        label="View All"
        :to="`/search?variant=${type}&sortBy=${searchSort}`"
        trailing-icon="fas:arrow-right"
        color="neutral"
        variant="link"
        size="sm"
        class="px-0"
        :aria-label="`View all ${title.toLowerCase()}`"
      />
    </template>

    <template #default="{ item }">
      <ResourceCardVertical v-if="item" :key="item.id" :res="item" />
      <PageDiscoverShareCard v-else :type="type" />
    </template>
  </PageDiscoverCardRow>
</template>
