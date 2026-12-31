<script lang="ts" setup>
import { usePendingUploads } from '~/composables/usePendingUploads';
import { useResourceFilters } from '~/composables/useResourceFilters';
import { formatDate } from '~/utils/format';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Uploads', robots: 'noindex' });

const { status } = useResourceFilters();
const isReview = computed(() => !status.value);

const { refresh: refreshCount } = await usePendingUploads();

const browser = useTemplateRef('browser');

const refresh = () => Promise.all([browser.value?.refresh(), refreshCount()]);

const getStatuses = (options: any) => {
  const getLabel = (label: string, value: string) => `${label} (${(options?.statuses.find((entry: any) => entry.value === value)?.count ?? 0).toLocaleString('en-US')})`;

  return [
    { value: '', label: getLabel('Waiting', 'waiting') },
    { value: 'private', label: getLabel('Private', 'private') },
    { value: 'public', label: getLabel('Public', 'public') },
    { value: 'all', label: getLabel('All', 'all') },
  ];
};
</script>
<template>
  <AppDashboardPanel title="Uploads">
    <!-- Whoever waits the longest comes first -->
    <ResourceBrowser ref="browser" url="/admin/uploads" :first-sort="isReview ? 'oldest' : 'latest'" is-list :hide-popular="isReview">
      <template #top="{ options }">
        <AppSwitch v-model="status" :items="getStatuses(options)" label="Status" />
      </template>

      <template #empty>
        <UEmpty icon="fas:check" title="No uploads to review" description="New uploads that require approval will appear here." />
      </template>

      <template #default="{ res }">
        <div class="flex items-center gap-2 rounded-lg pr-2 transition-colors hover:bg-accented">
          <div class="min-w-0 flex-1">
            <ResourceCardCompact :res="res" />
          </div>
          <!-- The buttons already tell that it is waiting -->
          <ResourceStatus :res="{ isPrivate: res.isPrivate }" compact />
          <ResourceDifficultyBadge v-if="res.difficulty" :difficulty="res.difficulty" plain class="w-28 text-xs max-md:hidden" />
          <time :datetime="res.createdAt" class="w-24 text-xs text-muted tabular-nums max-md:hidden">{{ formatDate(res.createdAt) }}</time>
          <ResourceReviewButtons v-if="!res.isPublished" :resource="res" compact @reviewed="refresh" />
          <UButton :to="`/studio/content/${res.id}`" icon="fas:pen" color="neutral" size="sm" title="Edit" :aria-label="`Edit ${res.name}`" :class="{ 'max-sm:hidden': !res.isPublished }" />
        </div>
      </template>
    </ResourceBrowser>
  </AppDashboardPanel>
</template>
