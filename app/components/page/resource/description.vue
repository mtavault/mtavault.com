<script lang="ts" setup>
import { renderMarkdown } from '~/utils/editor/markdown';
import { formatDate } from '~/utils/format';

const props = defineProps<{ resource: any }>();

const { cdn } = useRuntimeConfig().public;
const html = computed(() => props.resource.content && renderMarkdown(props.resource.content, cdn));

const formatCount = (count = 0, label: string) => `${count.toLocaleString('en-US')} ${count === 1 ? label : `${label}s`}`;
</script>
<template>
  <UPageCard :ui="{ container: 'gap-y-4' }">
    <ul class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-highlighted tabular-nums">
      <li class="flex items-center gap-2"><UIcon name="fas:eye" class="size-4 text-muted" />{{ formatCount(resource.views, 'view') }}</li>
      <li class="flex items-center gap-2"><UIcon name="fas:download" class="size-4 text-muted" />{{ formatCount(resource.downloads, 'download') }}</li>
      <li class="flex items-center gap-2">
        <UIcon name="fas:calendar" class="size-4 text-muted" />
        <time :datetime="resource.createdAt">{{ formatDate(resource.createdAt) }}</time>
      </li>
    </ul>

    <div v-if="html" class="rich-text" v-html="html" />
  </UPageCard>
</template>
