<script lang="ts" setup>
import { RESOURCE_PAGE_SIZE, useResourceFilters } from '~/composables/useResourceFilters';

const props = defineProps<{
  userId: string;
  source: 'resources' | 'likes';
  emptyIcon: string;
  emptyTitle: string;
  emptyDescription: string;
}>();

const { $api } = useNuxtApp();
const { page, sort, apiQuery } = useResourceFilters();

const sortItems = [
  { label: 'Latest', value: 'latest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Most popular', value: 'popular' },
  { label: 'Name', value: 'name' },
];

// Only what this list can change, the other filters belong to the browse page
const query = computed(() => ({
  sortBy: apiQuery.value.sortBy,
  sortOrder: apiQuery.value.sortOrder,
  page: page.value,
  limit: RESOURCE_PAGE_SIZE,
}));

const { data, status, error, refresh } = await useAsyncData(`user-${props.userId}-${props.source}`, () => $api<any>(`/user/${props.userId}/${props.source}`, { query: query.value }), {
  watch: [query],
});

const isLoading = computed(() => status.value === 'pending');
const total = computed(() => data.value?.total ?? 0);

const list = useTemplateRef('list');
const goToPage = (value: number) => {
  page.value = value;
  list.value?.scrollIntoView({ behavior: 'smooth' });
};
</script>
<template>
  <div ref="list" class="flex scroll-mt-20 flex-col gap-4">
    <AppLoadError v-if="error" title="Could not load results" @retry="refresh()" />
    <UEmpty v-else-if="data && !total && !isLoading" :icon="emptyIcon" :title="emptyTitle" :description="emptyDescription" />
    <template v-else>
      <div class="flex items-center justify-between gap-4">
        <p class="text-sm text-muted tabular-nums" aria-live="polite">{{ total.toLocaleString('en-US') }} {{ total === 1 ? 'result' : 'results' }}</p>
        <AppSortMenu v-model="sort" :options="sortItems" />
      </div>

      <ResourceCardList :resources="data?.data" :is-loading="isLoading" :placeholders="6" />

      <AppPagination :page="page" :limit="RESOURCE_PAGE_SIZE" :total="total" @update:page="goToPage" />
    </template>
  </div>
</template>
