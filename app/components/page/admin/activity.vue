<script lang="ts" setup>
import { labelMetrics, type ActivityMetric } from '~/utils/activity';
import { resourceTypes, type VariantType } from '~/utils/resource';

type MetricKey = 'views' | 'downloads' | 'uploads' | 'users' | 'comments';
type Activity = { since: string; uploadTypes: { type: VariantType; count: number }[]; metrics: Record<MetricKey, ActivityMetric> };

const labels: Record<MetricKey, string> = { views: 'Views', downloads: 'Downloads', uploads: 'New uploads', users: 'New users', comments: 'Comments' };

const { $api } = useNuxtApp();
const { data, error, refresh } = await useAsyncData('admin-activity', () => $api<Activity>('/admin/activity'));

const uploadTypes = computed(() => data.value?.uploadTypes.map(({ type, count }) => `${count.toLocaleString('en-US')} ${count === 1 ? type : resourceTypes[type].toLowerCase()}`).join(', '));
</script>
<template>
  <AppLoadError v-if="error" title="Could not load the activity" @retry="refresh()" />

  <AppActivityCard v-else-if="data" v-slot="{ shown }" :since="data.since" :metrics="labelMetrics(labels, data.metrics)">
    <p v-if="shown === 'uploads' && uploadTypes" class="text-sm text-muted">{{ uploadTypes }}</p>
  </AppActivityCard>
</template>
