<script lang="ts" setup>
import { getAwardLink, type ResourceAward } from '~/utils/award';
import { renderMarkdown } from '~/utils/editor/markdown';
import { formatDate } from '~/utils/format';

const props = defineProps<{ resource: any }>();

const { cdn } = useRuntimeConfig().public;
const html = computed(() => props.resource.content && renderMarkdown(props.resource.content, cdn));

const awards = computed<ResourceAward[]>(() => props.resource.awards ?? []);

const formatCount = (count = 0, label: string) => `${count.toLocaleString('en-US')} ${count === 1 ? label : `${label}s`}`;
</script>
<template>
  <UPageCard :ui="{ container: 'gap-y-4' }">
    <!-- Many awards move below the numbers -->
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <ul class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-highlighted tabular-nums">
        <li class="flex items-center gap-2"><UIcon name="fas:eye" class="size-4 text-muted" />{{ formatCount(resource.views, 'view') }}</li>
        <li class="flex items-center gap-2"><UIcon name="fas:download" class="size-4 text-muted" />{{ formatCount(resource.downloads, 'download') }}</li>
        <li class="flex items-center gap-2">
          <UIcon name="fas:calendar" class="size-4 text-muted" />
          <time :datetime="resource.createdAt">{{ formatDate(resource.createdAt) }}</time>
        </li>
      </ul>

      <ul v-if="awards.length" class="flex min-w-0 flex-wrap gap-2" aria-label="Awards">
        <li v-for="award in awards" :key="`${award.slug}-${award.period}`" class="max-w-full">
          <NuxtLink :to="getAwardLink(award)" class="flex rounded-full transition hover:brightness-125"><AwardBadge :award="award" :period="award.period" :place="award.place" /></NuxtLink>
        </li>
      </ul>
    </div>

    <div v-if="html" class="rich-text" v-html="html" />
  </UPageCard>
</template>
