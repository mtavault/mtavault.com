<script lang="ts" setup>
import { useContentProblems } from '~/composables/useContentProblems';
import { contentProblems, type ContentProblem } from '~/utils/admin';
import { typePaths, type VariantType } from '~/utils/resource';

type AffectedList = { total: number; pageSize: number; data: { id: string; sfu: string; type: VariantType; name: string; authors: any[] }[] };

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Problems', robots: 'noindex' });

const { $api } = useNuxtApp();
const route = useRoute();

const problem = computed<ContentProblem>(() => {
  const requested = String(route.query.problem);

  return Object.hasOwn(contentProblems, requested) ? (requested as ContentProblem) : 'thumbnail';
});
const page = computed(() => Math.max(1, Math.trunc(Number(route.query.page)) || 1));

const [{ data: counts }, { data: affected, error, refresh }] = await Promise.all([
  useContentProblems(),
  useAsyncData('affected-uploads', () => $api<AffectedList>('/admin/problems/list', { query: { problem: problem.value, page: page.value } }), { watch: [problem, page] }),
]);

const filters = computed(() =>
  (Object.keys(contentProblems) as ContentProblem[]).map((key) => {
    const count = counts.value?.find((entry) => entry.problem === key)?.count;

    return { key, label: count === undefined ? contentProblems[key].label : `${contentProblems[key].label} (${count.toLocaleString('en-US')})` };
  }),
);

const getPageLink = (number: number) => ({ query: { problem: problem.value, page: number > 1 ? number : undefined } });
</script>
<template>
  <PageAdminPanel title="Problems">
    <nav class="flex flex-wrap gap-1" aria-label="Problem">
      <UButton
        v-for="filter in filters"
        :key="filter.key"
        :to="{ query: { problem: filter.key } }"
        :label="filter.label"
        color="neutral"
        :variant="problem === filter.key ? 'soft' : 'ghost'"
        :aria-current="problem === filter.key ? 'page' : undefined"
      />
    </nav>

    <AppLoadError v-if="error" title="Could not load the uploads" @retry="refresh()" />
    <UEmpty v-else-if="!affected?.total" icon="fas:check" title="All good" description="No published upload has this problem." />

    <UPageCard v-else :icon="contentProblems[problem].icon" :title="contentProblems[problem].label">
      <div class="flex flex-col gap-3">
        <p class="text-sm text-muted">{{ contentProblems[problem].hint }}</p>

        <ul class="-mx-2 flex flex-col">
          <li v-for="res in affected.data" :key="res.id" class="flex items-center gap-2 rounded-lg pr-2 transition-colors hover:bg-accented">
            <div class="min-w-0 flex-1">
              <ResourceCardCompact :res="res" />
            </div>
            <UButton :to="`/${typePaths[res.type]}/${res.sfu}/edit`" icon="fas:pen" color="neutral" size="sm" title="Edit" :aria-label="`Edit ${res.name}`" />
          </li>
        </ul>

        <UPagination
          v-if="affected.total > affected.pageSize"
          class="self-center"
          :page="page"
          :items-per-page="affected.pageSize"
          :total="affected.total"
          :sibling-count="1"
          :to="getPageLink"
          color="neutral"
          variant="ghost"
          active-color="primary"
          active-variant="solid"
          :ui="{ item: 'min-w-8 justify-center tabular-nums', ellipsis: 'text-muted' }"
        />
      </div>
    </UPageCard>
  </PageAdminPanel>
</template>
