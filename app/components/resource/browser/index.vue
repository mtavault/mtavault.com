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
const { search, status, page, limit, sort, apiQuery, active, reset } = useResourceFilters(() => props.firstSort);

// Has to be before the first await, the parent wouldn't get it otherwise
defineExpose({ refresh: () => Promise.all([refresh(), refreshOptions()]) });

const [{ data, status: loadStatus, error, refresh }, { data: options, refresh: refreshOptions }] = await Promise.all([
  useAsyncData(`results-${props.url}`, () => $api<any>(props.url, { query: apiQuery.value }), { watch: [apiQuery] }),
  useAsyncData(`filters-${props.url}`, () => $api<any>(`${props.url}/filters`, { query: { status: status.value || undefined } }), { watch: [status] }),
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

const total = computed<number>(() => data.value?.total ?? 0);

const results = useTemplateRef<HTMLElement>('results');

const goToPage = (value: number) => {
  page.value = value;
  // Inside of a dashboard, only a part of the page scrolls
  results.value?.scrollIntoView({ behavior: 'smooth' });
};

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
        <div class="flex flex-wrap items-center rounded-lg border border-default bg-elevated transition-colors has-[input:focus-visible]:border-primary" :class="{ raised: isList }">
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
              <template v-if="total">{{ total.toLocaleString('en-US') }} {{ total === 1 ? 'result' : 'results' }}</template>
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
        <div v-else-if="isList" class="raised flex flex-col rounded-xl border border-default bg-elevated p-2">
          <template v-if="data">
            <div v-for="res in data.data" :key="res.id" :class="{ 'opacity-50': isLoading }">
              <slot :res="res" />
            </div>
          </template>
          <template v-else>
            <USkeleton v-for="i in 12" :key="i" class="h-14 rounded-lg" />
          </template>
        </div>
        <ResourceCardList v-else :resources="data?.data" :is-loading="isLoading" :placeholders="12" />

        <AppPagination v-if="!error" v-model:limit="limit" :page="page" :total="total" :limits="[RESOURCE_PAGE_SIZE, 48, 96]" @update:page="goToPage" />
      </div>
    </div>

    <!-- Filters on small screens -->
    <USlideover v-model:open="isFilterOpen" title="Filters" side="left" :ui="{ overlay: 'z-500', content: 'z-501' }">
      <template #body>
        <ResourceBrowserFilters :options="options" />
      </template>
      <template #footer>
        <UButton :label="`Show ${total.toLocaleString('en-US')} results`" variant="solid" size="lg" block @click="isFilterOpen = false" />
      </template>
    </USlideover>
  </div>
</template>
