<script lang="ts" setup>
import { useAdminSections } from '~/composables/useAdminSections';
import { resourceTypes, typeIcons } from '~/utils/resource';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Admin', robots: 'noindex' });

const { $api } = useNuxtApp();
const sections = useAdminSections();
const canReviewAuthors = computed(() => sections.value.some((section) => section.to === '/admin/authors'));

const { data: filters } = await useAsyncData('resource-filters', () => $api<any>('/resource/filters'));

const content = computed(() =>
  Object.entries(resourceTypes).map(([type, label]) => ({
    label,
    icon: typeIcons[type as keyof typeof typeIcons],
    count: filters.value?.types.find((entry: any) => entry.value === type)?.count ?? 0,
  })),
);
</script>
<template>
  <PageAdminPanel title="Overview">
    <UPageCard icon="fas:layer-group" title="Published">
      <ul class="flex flex-wrap gap-x-8 gap-y-4">
        <li v-for="entry in content" :key="entry.label">
          <UUser :avatar="{ icon: entry.icon }" :name="entry.count.toLocaleString('en-US')" :description="entry.label" size="lg" :ui="{ name: 'tabular-nums' }" />
        </li>
      </ul>
    </UPageCard>

    <PageAdminAuthorSummary v-if="canReviewAuthors" />
  </PageAdminPanel>
</template>
