<script lang="ts" setup>
import { useAdminSections } from '~/composables/useAdminSections';
import { useLinkedAuthors } from '~/composables/useLinkedAuthors';
import { typePlurals, typeIcons } from '~/utils/resource';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Admin', robots: 'noindex' });

const { $api } = useNuxtApp();
const sections = useAdminSections();
const canOpen = (path: string) => sections.value.some((section) => section.to === path);

const canReviewUploads = canOpen('/admin/uploads');
const canReviewComments = canOpen('/admin/comments');
const canReviewAuthors = canOpen('/admin/authors');
const canBlockVisitors = canOpen('/admin/abuse');
const canSeeSystem = canOpen('/admin/system');

const [{ data: filters }, linked] = await Promise.all([useAsyncData('resource-filters', () => $api<any>('/resource/filters')), canReviewAuthors ? useLinkedAuthors() : undefined]);

const content = computed(() => [
  ...Object.entries(typePlurals).map(([type, label]) => ({
    label,
    icon: typeIcons[type as keyof typeof typeIcons],
    count: filters.value?.types.find((entry: any) => entry.value === type)?.count ?? 0,
  })),
  ...(linked?.data.value ? [{ label: 'Linked authors', icon: 'fas:link', count: linked.data.value.length }] : []),
]);
</script>
<template>
  <AppDashboardPanel title="Overview">
    <PageAdminAttention
      v-if="canReviewUploads || canReviewComments || canReviewAuthors || canBlockVisitors || canSeeSystem"
      :can-review-uploads="canReviewUploads"
      :can-review-comments="canReviewComments"
      :can-review-authors="canReviewAuthors"
      :can-block-visitors="canBlockVisitors"
      :can-see-system="canSeeSystem"
    />

    <PageAdminActivity v-if="canReviewUploads" />

    <PageAdminProblemSummary v-if="canReviewUploads" />

    <UPageCard icon="fas:layer-group" title="Published">
      <ul class="flex flex-wrap gap-x-8 gap-y-4">
        <li v-for="entry in content" :key="entry.label">
          <UUser :avatar="{ icon: entry.icon }" :name="entry.count.toLocaleString('en-US')" :description="entry.label" size="lg" :ui="{ name: 'tabular-nums' }" />
        </li>
      </ul>
    </UPageCard>
  </AppDashboardPanel>
</template>
