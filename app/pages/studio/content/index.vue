<script lang="ts" setup>
import { useResourceFilters } from '~/composables/useResourceFilters';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Content', robots: 'noindex' });

const { status } = useResourceFilters();

const countOf = (options: { value: string; count: number }[] = [], value: string) => options.find((option) => option.value === value)?.count ?? 0;

const getStatuses = (options: any) => [
  { value: '', label: 'All', count: options?.types.reduce((sum: number, type: { count: number }) => sum + type.count, 0) ?? 0 },
  { value: 'public', label: 'Public', count: countOf(options?.statuses, 'public') },
  { value: 'private', label: 'Private', count: countOf(options?.statuses, 'private') },
  { value: 'waiting', label: 'Waiting', count: countOf(options?.statuses, 'waiting') },
];
</script>
<template>
  <AppDashboardPanel title="Content">
    <ResourceBrowser url="/studio/content" is-list>
      <template #top="{ options }">
        <div class="flex flex-wrap gap-1" role="group" aria-label="Status">
          <UButton
            v-for="entry in getStatuses(options)"
            :key="entry.value"
            :label="`${entry.label} (${entry.count})`"
            color="neutral"
            :variant="status === entry.value ? 'soft' : 'ghost'"
            :aria-pressed="status === entry.value"
            @click="status = entry.value"
          />
        </div>
      </template>

      <template #empty>
        <PageStudioNoUploads />
      </template>

      <template #default="{ res }">
        <PageStudioContentRow :res="res" />
      </template>
    </ResourceBrowser>
  </AppDashboardPanel>
</template>
