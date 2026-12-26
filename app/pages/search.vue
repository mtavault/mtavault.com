<script lang="ts" setup>
const { $api } = useNuxtApp();
const { search, page, limit, sort, apiQuery, active, reset } = useResourceFilters();

useSeoMeta({
  title: 'Browse All',
  description: 'Search and filter every map, resource and model on mtavault.',
});

const [{ data, status, error, refresh }, { data: options }] = await Promise.all([
  useAsyncData('resources', () => $api<any>('/resource', { query: apiQuery.value }), { watch: [apiQuery] }),
  useAsyncData('resource-filters', () => $api<any>('/resource/filters')),
]);

const isLoading = computed(() => status.value === 'pending');
const isFilterOpen = ref(false);

const searchInput = ref(search.value);
watch(search, (value) => (searchInput.value = value));
watchDebounced(
  searchInput,
  (value) => {
    if (value.trim() !== search.value) search.value = value.trim();
  },
  { debounce: 400, maxWait: 2000 },
);

const sortItems = computed(() => [
  ...(search.value ? [{ label: 'Best match', value: 'relevance' }] : []),
  { label: 'Latest', value: 'latest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Most viewed', value: 'popular' },
  { label: 'Name', value: 'name' },
]);
const limitItems = [RESOURCE_PAGE_SIZE, 48, 96].map((value) => ({ label: `${value} per page`, value }));

const range = computed(() => {
  const { total = 0, page = 1, limit = RESOURCE_PAGE_SIZE } = data.value ?? {};
  return { total, first: total ? (page - 1) * limit + 1 : 0, last: Math.min(page * limit, total) };
});

const pageCount = computed(() => Math.max(1, Math.ceil(range.value.total / limit.value)));

const goToPage = (value: number) => {
  page.value = value;
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const resetAll = () => {
  searchInput.value = '';
  navigateTo({ query: {} });
};
</script>
<template>
  <AppBackdrop />
  <UContainer>
    <div class="flex flex-col gap-6 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-6">
      <UPageAside :ui="{ root: 'py-4 lg:ms-0 lg:ps-0 lg:pe-0 [scrollbar-width:none]' }">
        <div class="rounded-lg border border-default bg-elevated p-2 py-3">
          <PageSearchFilters :options="options" />
        </div>
      </UPageAside>

      <div class="flex min-w-0 flex-col gap-4 py-4">
        <!-- Toolbar -->
        <div class="flex flex-wrap items-center rounded-lg border border-default bg-elevated transition-colors has-[input:focus-visible]:border-primary">
          <UInput
            v-model="searchInput"
            type="search"
            variant="none"
            size="xl"
            icon="fas:magnifying-glass"
            :loading="isLoading"
            placeholder="Search by name, author or tag..."
            aria-label="Search"
            class="w-full sm:w-auto sm:flex-1"
            :ui="{ base: 'h-12 placeholder:text-muted', leading: 'ps-4', leadingIcon: 'size-4 text-muted' }"
          />
          <div class="flex w-full items-center gap-1 border-t border-default p-1.5 sm:w-auto sm:border-t-0 sm:pl-0">
            <UButton class="lg:hidden" icon="fas:sliders" label="Filters" color="neutral" variant="ghost" size="lg" @click="isFilterOpen = true">
              <template #trailing v-if="active.length">
                <span class="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 text-white">{{ active.length }}</span>
              </template>
            </UButton>
            <p class="px-3 text-sm whitespace-nowrap text-muted tabular-nums max-sm:ml-auto" aria-live="polite">
              <template v-if="range.total">{{ range.total.toLocaleString('en-US') }} {{ range.total === 1 ? 'result' : 'results' }}</template>
              <template v-else-if="!isLoading && !error">No results</template>
            </p>
            <USeparator orientation="vertical" class="h-6" />
            <USelect
              v-model="sort"
              :items="sortItems"
              variant="ghost"
              icon="fas:arrow-down-wide-short"
              aria-label="Sort by"
              size="lg"
              :content="{ align: 'end' }"
              :ui="{ base: 'text-sm', leadingIcon: 'size-4 text-muted', trailingIcon: 'size-3.5' }"
              class="w-40 font-medium"
            />
          </div>
        </div>

        <!-- Active filters -->
        <div class="flex flex-wrap items-center gap-1.5" v-if="active.length">
          <UButton
            v-for="chip in active"
            :key="chip.key"
            :label="chip.label"
            trailing-icon="fas:xmark"
            size="sm"
            class="rounded-full px-3"
            :ui="{ trailingIcon: 'size-3' }"
            :aria-label="`Remove filter ${chip.label}`"
            @click="chip.remove"
          />
          <UButton label="Clear all" color="neutral" variant="ghost" size="sm" class="rounded-full px-3 text-muted" @click="reset" />
        </div>

        <!-- Results -->
        <UEmpty
          v-if="error"
          icon="fas:triangle-exclamation"
          title="Could not load results"
          description="Something went wrong while loading. Please try again."
          :actions="[{ label: 'Try again', onClick: () => refresh() }]"
        />
        <UEmpty
          v-else-if="data && !data.data.length && !isLoading"
          icon="fas:magnifying-glass"
          title="Nothing found"
          description="No results match your search and filters."
          :actions="[{ label: 'Clear search and filters', onClick: resetAll }]"
        />
        <div v-else class="flex flex-col gap-2">
          <template v-if="data">
            <ResourceCardHorizontal v-for="res in data.data" :key="res.id" :res="res" :class="{ 'opacity-50': isLoading }" />
          </template>
          <template v-else>
            <USkeleton v-for="i in 12" :key="i" class="h-28 rounded-lg sm:h-34" />
          </template>
        </div>

        <!-- Pagination, stays in reach while scrolling through the list -->
        <nav
          v-if="range.total > RESOURCE_PAGE_SIZE && !error"
          aria-label="Pages"
          class="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-lg border border-accented bg-(--surface-solid)/85 p-1.5 shadow-xl shadow-black/50 backdrop-blur-md"
        >
          <!-- Small screens -->
          <div class="flex flex-1 items-center justify-between sm:hidden">
            <UButton icon="fas:chevron-left" color="neutral" variant="ghost" size="lg" aria-label="Previous page" :disabled="page <= 1" @click="goToPage(page - 1)" />
            <p class="text-sm text-muted tabular-nums">
              Page <span class="font-semibold text-highlighted">{{ page.toLocaleString('en-US') }}</span> of {{ pageCount.toLocaleString('en-US') }}
            </p>
            <UButton icon="fas:chevron-right" color="neutral" variant="ghost" size="lg" aria-label="Next page" :disabled="page >= pageCount" @click="goToPage(page + 1)" />
          </div>

          <UPagination
            class="max-sm:hidden"
            :page="page"
            :items-per-page="limit"
            :total="range.total"
            show-edges
            :sibling-count="1"
            color="neutral"
            variant="ghost"
            active-color="primary"
            active-variant="solid"
            :ui="{ item: 'min-w-8 justify-center tabular-nums', ellipsis: 'text-muted' }"
            @update:page="goToPage"
          >
            <!-- The first and last page already have a number -->
            <template #first><span /></template>
            <template #last><span /></template>
          </UPagination>

          <div class="flex items-center gap-1 max-sm:hidden">
            <p class="px-2 text-sm text-muted tabular-nums max-md:hidden">{{ range.first.toLocaleString('en-US') }}–{{ range.last.toLocaleString('en-US') }} of {{ range.total.toLocaleString('en-US') }}</p>
            <USeparator orientation="vertical" class="h-6 max-md:hidden" />
            <USelect v-model="limit" :items="limitItems" variant="ghost" aria-label="Results per page" :content="{ align: 'end' }" :ui="{ base: 'text-sm', trailingIcon: 'size-3.5' }" class="w-34 font-medium" />
          </div>
        </nav>
      </div>
    </div>

    <!-- Filters on small screens -->
    <USlideover v-model:open="isFilterOpen" title="Filters" side="left" :ui="{ overlay: 'z-500', content: 'z-501' }">
      <template #body>
        <PageSearchFilters :options="options" />
      </template>
      <template #footer>
        <UButton :label="`Show ${range.total.toLocaleString('en-US')} results`" variant="solid" size="lg" block @click="isFilterOpen = false" />
      </template>
    </USlideover>
  </UContainer>
</template>
