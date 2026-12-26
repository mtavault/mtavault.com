<script lang="ts" setup>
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
  { label: 'Most viewed', value: 'popular' },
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
    <UEmpty
      v-if="error"
      icon="fas:triangle-exclamation"
      title="Could not load results"
      description="Something went wrong while loading. Please try again."
      :actions="[{ label: 'Try again', onClick: () => refresh() }]"
    />
    <UEmpty v-else-if="data && !total && !isLoading" :icon="emptyIcon" :title="emptyTitle" :description="emptyDescription" />
    <template v-else>
      <div class="flex items-center justify-between gap-4">
        <p class="text-sm text-muted tabular-nums" aria-live="polite">{{ total.toLocaleString('en-US') }} {{ total === 1 ? 'result' : 'results' }}</p>
        <USelect
          v-model="sort"
          :items="sortItems"
          variant="ghost"
          icon="fas:arrow-down-wide-short"
          aria-label="Sort by"
          :content="{ align: 'end' }"
          :ui="{ base: 'text-sm', leadingIcon: 'size-4 text-muted', trailingIcon: 'size-3.5' }"
          class="w-40 font-medium"
        />
      </div>

      <div class="flex flex-col gap-2">
        <template v-if="data">
          <ResourceCardHorizontal v-for="res in data.data" :key="res.id" :res="res" :class="{ 'opacity-50': isLoading }" />
        </template>
        <template v-else>
          <USkeleton v-for="i in 6" :key="i" class="h-28 rounded-lg sm:h-34" />
        </template>
      </div>

      <UPagination
        v-if="total > RESOURCE_PAGE_SIZE"
        class="self-center"
        :page="page"
        :items-per-page="RESOURCE_PAGE_SIZE"
        :total="total"
        :sibling-count="1"
        color="neutral"
        variant="ghost"
        active-color="primary"
        active-variant="solid"
        :ui="{ item: 'min-w-8 justify-center tabular-nums', ellipsis: 'text-muted' }"
        @update:page="goToPage"
      />
    </template>
  </div>
</template>
