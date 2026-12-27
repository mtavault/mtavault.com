<script lang="ts" setup>
import { labelMetrics, uploadMetrics, type UploadActivity } from '~/utils/activity';
import { useResource } from '~/composables/useResource';

const route = useRoute();
const { $api } = useNuxtApp();

const { data: resource } = await useResource(route.params.id as string);
const { data, error, refresh } = await useAsyncData(`activity-${route.params.id}`, () => $api<UploadActivity>(`/studio/content/${resource.value.id}/activity`));

const totals = computed(() => [
  { label: 'Views', icon: 'fas:eye', count: resource.value.views || 0 },
  { label: 'Downloads', icon: 'fas:download', count: resource.value.downloads || 0 },
  { label: 'Likes', icon: 'fas:heart', count: resource.value.favCount || 0 },
]);
</script>
<template>
  <div class="flex flex-col gap-6">
    <AppLoadError v-if="error" title="Could not load the statistics" @retry="refresh()" />
    <AppActivityCard v-else-if="data" :since="data.since" :metrics="labelMetrics(uploadMetrics, data.metrics)" />

    <UPageCard icon="fas:layer-group" title="All Time">
      <ul class="flex flex-wrap gap-x-8 gap-y-4">
        <li v-for="{ label, icon, count } in totals" :key="label">
          <UUser :avatar="{ icon }" :name="count.toLocaleString('en-US')" :description="label" size="lg" :ui="{ name: 'tabular-nums' }" />
        </li>
      </ul>
    </UPageCard>
  </div>
</template>
