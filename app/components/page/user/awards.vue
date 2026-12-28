<script lang="ts" setup>
import { formatPeriod, getAwardLink, groupAwards, placeColors, placeLabels, type UserAward } from '~/utils/award';

const props = defineProps<{ awards: UserAward[] }>();

const groups = computed(() => groupAwards(props.awards));
</script>
<template>
  <!-- One badge for each award, so it stays small with many of them -->
  <ul class="flex flex-wrap gap-1.5" aria-label="Awards">
    <li v-for="{ award, entries, bestPlace, winCount } in groups" :key="award.slug" class="max-w-full">
      <UPopover :content="{ align: 'start' }" :ui="{ content: 'w-72 max-w-[calc(100vw-2rem)] p-2' }">
        <button
          type="button"
          class="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-(--award-color)/20 px-2.5 py-1 text-xs font-medium text-highlighted ring ring-(--award-color)/40 transition-colors ring-inset hover:bg-(--award-color)/35 focus-visible:outline-2 focus-visible:outline-primary"
          :style="{ '--award-color': placeColors[bestPlace] || award.color || 'var(--ui-primary)' }"
        >
          <UIcon v-if="award.icon" :name="award.icon" class="size-3 shrink-0 text-(--award-color)" />
          <span v-if="!winCount" class="shrink-0 text-(--award-color)">{{ placeLabels[bestPlace] }}</span>
          <span class="truncate">{{ award.name }}</span>
          <span v-if="winCount > 1" class="shrink-0 text-toned tabular-nums" :title="`Won ${winCount} times`">×{{ winCount }}</span>
        </button>

        <template #content>
          <ul class="flex max-h-72 flex-col overflow-y-auto" :aria-label="award.name">
            <li v-for="{ period, place, resource } in entries" :key="`${period}-${resource.id}`">
              <ResourceLink
                :id="resource.sfu"
                :type="resource.type"
                class="flex items-center gap-2.5 rounded-md p-1.5 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              >
                <span class="aspect-video h-9 shrink-0 overflow-hidden rounded">
                  <ResourceThumbnail :resource="resource" width="160" height="90" loading="lazy" alt="" class="size-full object-cover" />
                </span>
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="truncate text-sm font-medium text-highlighted">{{ resource.name }}</span>
                  <span v-if="period" class="text-xs text-muted">{{ formatPeriod(period) }}</span>
                </span>
                <span v-if="period" class="shrink-0 text-xs font-semibold" :style="{ color: placeColors[place] }">{{ placeLabels[place] }}</span>
              </ResourceLink>
            </li>
          </ul>
          <UButton :to="getAwardLink(award)" label="All winners" trailing-icon="fas:arrow-right" color="neutral" variant="ghost" size="sm" block class="mt-1" />
        </template>
      </UPopover>
    </li>
  </ul>
</template>
