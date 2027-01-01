<script lang="ts" setup>
import { getLogIcon, getLogText, logAreas, type AdminLogEntry } from '~/utils/admin-log';
import { formatTimeAgo } from '~/utils/format';

type AdminLog = { total: number; pageSize: number; data: AdminLogEntry[] };

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Admin log', robots: 'noindex' });

const ALL = 'all';
const areaItems = [{ label: 'All areas', value: ALL, icon: 'fas:layer-group' }, ...Object.entries(logAreas).map(([value, { label, icon }]) => ({ label, value, icon }))];

const { $api } = useNuxtApp();
const route = useRoute();

const area = computed(() => {
  const requested = String(route.query.area);

  return Object.hasOwn(logAreas, requested) ? requested : undefined;
});
const page = computed(() => Math.max(1, Math.trunc(Number(route.query.page)) || 1));

const { data: log, error, refresh } = await useAsyncData('admin-log', () => $api<AdminLog>('/admin/log', { query: { area: area.value, page: page.value } }), { watch: [area, page] });

const selectArea = (value: string) => navigateTo({ query: { area: value === ALL ? undefined : value } });

const results = useTemplateRef<HTMLElement>('results');

const goToPage = (number: number) => {
  navigateTo({ query: { area: area.value, page: number > 1 ? number : undefined } });
  // Only a part of the page scrolls
  results.value?.scrollIntoView({ behavior: 'smooth' });
};
</script>
<template>
  <AppDashboardPanel title="Admin log">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p class="min-w-0 flex-1 basis-80 text-sm text-muted">Actions of all administrators. Changes to an upload are listed on its Changes tab. Entries are deleted after one year.</p>
      <USelect :model-value="area ?? ALL" :items="areaItems" :icon="area ? logAreas[area]?.icon : 'fas:layer-group'" aria-label="Area" class="w-44" @update:model-value="selectArea" />
    </div>

    <AppLoadError v-if="error" title="Could not load the log" @retry="refresh()" />
    <UEmpty v-else-if="!log?.total" icon="fas:clipboard-list" title="No entries" description="New actions will appear here." />

    <div v-else ref="results" class="flex scroll-mt-40 flex-col gap-6">
      <UPageCard :ui="{ container: 'min-w-0' }">
        <ul class="flex flex-col divide-y divide-default">
          <li v-for="entry in log.data" :key="entry.id" class="flex gap-3 py-3 text-sm first:pt-0 last:pb-0">
            <UIcon :name="getLogIcon(entry)" class="mt-1 size-4 shrink-0 text-muted" aria-hidden="true" />

            <p class="min-w-0 flex-1 leading-6 wrap-anywhere text-toned">
              <ResourceAuthor v-if="entry.user" :author="entry.user" />
              <span v-else class="font-medium">Deleted user</span>
              {{ getLogText(entry) }}
            </p>

            <time :datetime="entry.createdAt" :title="new Date(entry.createdAt).toLocaleString('en-US')" class="shrink-0 text-xs leading-6 text-muted">{{ formatTimeAgo(entry.createdAt) }}</time>
          </li>
        </ul>
      </UPageCard>

      <AppPagination :page="page" :limit="log.pageSize" :total="log.total" @update:page="goToPage" />
    </div>
  </AppDashboardPanel>
</template>
