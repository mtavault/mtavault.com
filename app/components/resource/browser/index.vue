<script lang="ts" setup>
import { RESOURCE_PAGE_SIZE, useResourceFilters } from '~/composables/useResourceFilters';

const props = defineProps<{
  /** Where the results come from, the filter options are in the same place */
  url: string;
  firstSort?: string;
  /** Small rows without the sidebar, for the admin area and the studio */
  isList?: boolean;
  hidePopular?: boolean;
}>();

const { $api } = useNuxtApp();
const { search, status, page, limit, sort, apiQuery, active, reset } = useResourceFilters(props.firstSort);

// Has to be before the first await, the parent wouldn't get it otherwise
defineExpose({ refresh: () => Promise.all([refresh(), refreshOptions()]) });

const [{ data, status: loadStatus, error, refresh }, { data: options, refresh: refreshOptions }] = await Promise.all([
  useAsyncData(`results-${props.url}`, () => $api<any>(props.url, { query: apiQuery.value }), { watch: [apiQuery] }),
  useAsyncData(`filters-${props.url}`, () => $api<any>(`${props.url}/filters`)),
]);

const isLoading = computed(() => loadStatus.value === 'pending');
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

const limitItems = [RESOURCE_PAGE_SIZE, 48, 96].map((value) => ({ label: `${value} per page`, value }));

const range = computed(() => {
  const { total = 0, page = 1, limit = RESOURCE_PAGE_SIZE } = data.value ?? {};
  return { total, first: total ? (page - 1) * limit + 1 : 0, last: Math.min(page * limit, total) };
});

const pageCount = computed(() => Math.max(1, Math.ceil(range.value.total / limit.value)));

const results = useTemplateRef<HTMLElement>('results');

const goToPage = (value: number) => {
  page.value = value;
  // Inside of a dashboard, only a part of the page scrolls
  results.value?.scrollIntoView({ behavior: 'smooth' });
};

// The last page can disappear while uploads are reviewed
const leaveMissingPage = () => {
  if (data.value && !data.value.data.length && page.value > pageCount.value) page.value = pageCount.value;
};

watch(data, leaveMissingPage);
onMounted(leaveMissingPage);

const resetAll = () => {
  searchInput.value = '';
  navigateTo({ query: {} });
};
</script>
<template>
  <div>
    <div class="flex flex-col gap-6" :class="{ 'lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]': !isList }">
      <UPageAside v-if="!isList" :ui="{ root: 'py-4 lg:ms-0 lg:ps-0 lg:pe-0 [scrollbar-width:none]' }">
        <div class="rounded-lg border border-default bg-elevated p-2 py-3">
          <ResourceBrowserFilters :options="options" />
        </div>
      </UPageAside>

      <div ref="results" class="flex min-w-0 scroll-mt-40 flex-col gap-4" :class="{ 'py-4': !isList }">
        <slot name="top" :options="options" />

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
            <UButton :class="{ 'lg:hidden': !isList }" icon="fas:sliders" label="Filters" color="neutral" variant="ghost" size="lg" @click="isFilterOpen = true">
              <template #trailing v-if="active.length">
                <span class="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 text-white">{{ active.length }}</span>
              </template>
            </UButton>
            <p class="px-1 text-sm whitespace-nowrap text-muted tabular-nums max-sm:ml-auto sm:px-3" aria-live="polite">
              <template v-if="range.total">{{ range.total.toLocaleString('en-US') }} {{ range.total === 1 ? 'result' : 'results' }}</template>
              <template v-else-if="!isLoading && !error">No results</template>
            </p>
            <USeparator orientation="vertical" class="h-6" />
            <ResourceBrowserSortMenu v-model="sort" :has-search="!!search" :hide-popular="hidePopular" />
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
        <AppLoadError v-if="error" title="Could not load results" @retry="refresh()" />
        <slot v-else-if="$slots.empty && data && !data.total && !search && !status && !active.length" name="empty" />
        <UEmpty
          v-else-if="data && !data.data.length && !isLoading"
          icon="fas:magnifying-glass"
          title="Nothing found"
          description="No results match your search and filters."
          :actions="[{ label: 'Clear search and filters', onClick: resetAll }]"
        />
        <div v-else class="flex flex-col" :class="isList ? 'rounded-lg border border-default bg-elevated p-2' : 'gap-2'">
          <template v-if="data">
            <div v-for="res in data.data" :key="res.id" :class="{ 'opacity-50': isLoading }">
              <slot :res="res"><ResourceCardHorizontal :res="res" /></slot>
            </div>
          </template>
          <template v-else>
            <USkeleton v-for="i in 12" :key="i" class="rounded-lg" :class="isList ? 'h-14' : 'h-28 sm:h-34'" />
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
            <p class="px-2 text-sm text-muted tabular-nums max-md:hidden">
              {{ range.first.toLocaleString('en-US') }}–{{ range.last.toLocaleString('en-US') }} of {{ range.total.toLocaleString('en-US') }}
            </p>
            <USeparator orientation="vertical" class="h-6 max-md:hidden" />
            <USelect
              v-model="limit"
              :items="limitItems"
              variant="ghost"
              aria-label="Results per page"
              :content="{ align: 'end' }"
              :ui="{ base: 'text-sm', trailingIcon: 'size-3.5' }"
              class="w-34 font-medium"
            />
          </div>
        </nav>
      </div>
    </div>

    <!-- Filters on small screens -->
    <USlideover v-model:open="isFilterOpen" title="Filters" side="left" :ui="{ overlay: 'z-500', content: 'z-501' }">
      <template #body>
        <ResourceBrowserFilters :options="options" />
      </template>
      <template #footer>
        <UButton :label="`Show ${range.total.toLocaleString('en-US')} results`" variant="solid" size="lg" block @click="isFilterOpen = false" />
      </template>
    </USlideover>
  </div>
</template>
