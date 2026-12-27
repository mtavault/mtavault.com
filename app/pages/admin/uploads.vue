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
  <PageAdminPanel title="Uploads">
    <PageSearchBrowser ref="browser" v-slot="{ res }" url="/upload/pending" first-sort="oldest" is-review>
      <div class="flex items-center gap-2 rounded-lg pr-2 transition-colors hover:bg-accented">
        <div class="min-w-0 flex-1">
          <ResourceCardCompact :res="res" />
        </div>
        <ResourceDifficultyBadge v-if="res.difficulty" :difficulty="res.difficulty" plain class="w-28 text-xs max-md:hidden" />
        <time :datetime="res.createdAt" class="w-24 text-xs text-muted tabular-nums max-md:hidden">{{ formatDate(res.createdAt) }}</time>
        <PageResourceReviewButtons :resource="res" compact @reviewed="refresh" />
      </div>
    </PageSearchBrowser>
  </PageAdminPanel>
</template>
