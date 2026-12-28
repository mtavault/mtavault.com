<script lang="ts" setup>
import { fillGoal, getLevelLabel, type AutomaticAward } from '~/utils/automatic-award';
import { formatPeriod, getAwardLink, type ResourceAward } from '~/utils/award';
import { renderMarkdown } from '~/utils/editor/markdown';
import { formatDate } from '~/utils/format';

const props = defineProps<{ resource: any }>();

const { cdn } = useRuntimeConfig().public;
const html = computed(() => props.resource.content && renderMarkdown(props.resource.content, cdn));

const awards = computed<ResourceAward[]>(() => props.resource.awards ?? []);
const automaticAwards = computed(() =>
  ((props.resource.automaticAwards ?? []) as AutomaticAward[]).map((award) => ({
    ...award,
    name: fillGoal(award.name, award.goal),
    description: award.description && fillGoal(award.description, award.goal),
    level: getLevelLabel(award),
  })),
);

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

      <ul v-if="awards.length || automaticAwards.length" class="flex min-w-0 flex-wrap items-center gap-1.5 sm:ml-auto" aria-label="Awards">
        <li v-for="award in awards" :key="`${award.slug}-${award.period}`">
          <NuxtLink :to="getAwardLink(award)" class="group/award flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <AwardIconBadge :award="award" :place="award.place" reverse>
              <span v-if="award.period" class="font-medium text-muted">{{ formatPeriod(award.period) }}</span>
            </AwardIconBadge>
          </NuxtLink>
        </li>
        <li v-for="award in automaticAwards" :key="award.id">
          <UPopover :content="{ align: 'end' }" :ui="{ content: 'max-w-64 p-3 text-sm' }">
            <button type="button" class="group/award flex cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              <AwardIconBadge :award="award" subtle reverse>
                <span v-if="award.level" class="text-muted tabular-nums">{{ award.level }}</span>
              </AwardIconBadge>
            </button>

            <template #content>
              <p class="font-semibold text-highlighted">{{ award.name }}</p>
              <p v-if="award.description" class="text-toned">{{ award.description }}</p>
            </template>
          </UPopover>
        </li>
      </ul>
    </div>

    <div v-if="html" class="rich-text" v-html="html" />
  </UPageCard>
</template>
