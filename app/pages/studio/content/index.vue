<script lang="ts" setup>
import { useResourceFilters } from '~/composables/useResourceFilters';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Content', robots: 'noindex' });

const { status } = useResourceFilters();

const countOf = (options: { value: string; count: number }[] = [], value: string) => options.find((option) => option.value === value)?.count ?? 0;

const getStatuses = (options: any) => {
  const total = options?.types.reduce((sum: number, type: { count: number }) => sum + type.count, 0) ?? 0;

  return [
    { value: '', label: `All (${total})` },
    { value: 'public', label: `Public (${countOf(options?.statuses, 'public')})` },
    { value: 'private', label: `Private (${countOf(options?.statuses, 'private')})` },
    { value: 'waiting', label: `Waiting (${countOf(options?.statuses, 'waiting')})` },
  ];
};
</script>
<template>
  <AppDashboardPanel title="Content">
    <ResourceBrowser url="/studio/content" is-list>
      <template #top="{ options }">
        <AppSwitch v-model="status" :items="getStatuses(options)" label="Status" />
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
