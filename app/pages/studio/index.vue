<script lang="ts" setup>
import { labelMetrics, uploadMetrics, type UploadActivity } from '~/utils/activity';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Studio', robots: 'noindex' });

const { $api } = useNuxtApp();
const { data, error, refresh } = await useAsyncData('studio-activity', () => $api<UploadActivity & { uploads: number }>('/studio/activity'));
</script>
<template>
  <AppDashboardPanel title="Overview">
    <AppLoadError v-if="error" title="Could not load your statistics" @retry="refresh()" />
    <PageStudioNoUploads v-else-if="data && !data.uploads" />

    <template v-else-if="data">
      <AppActivityCard :since="data.since" :metrics="labelMetrics(uploadMetrics, data.metrics)" />
      <PageStudioNewestComments />
    </template>
  </AppDashboardPanel>
</template>
