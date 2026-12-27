<script lang="ts" setup>
import { usePendingUploads } from '~/composables/usePendingUploads';
import { formatDate } from '~/utils/format';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Uploads', robots: 'noindex' });

const { refresh: refreshCount } = await usePendingUploads();

const browser = useTemplateRef('browser');

const refresh = () => Promise.all([browser.value?.refresh(), refreshCount()]);
</script>
<template>
  <AppDashboardPanel title="Uploads">
    <PageSearchBrowser ref="browser" url="/upload/pending" first-sort="oldest" is-list hide-popular>
      <template #empty>
        <UEmpty icon="fas:check" title="All done" description="There is nothing waiting for approval." />
      </template>

      <template #default="{ res }">
        <div class="flex items-center gap-2 rounded-lg pr-2 transition-colors hover:bg-accented">
          <div class="min-w-0 flex-1">
            <ResourceCardCompact :res="res" />
          </div>
          <ResourceDifficultyBadge v-if="res.difficulty" :difficulty="res.difficulty" plain class="w-28 text-xs max-md:hidden" />
          <time :datetime="res.createdAt" class="w-24 text-xs text-muted tabular-nums max-md:hidden">{{ formatDate(res.createdAt) }}</time>
          <PageResourceReviewButtons :resource="res" compact @reviewed="refresh" />
        </div>
      </template>
    </PageSearchBrowser>
  </AppDashboardPanel>
</template>
