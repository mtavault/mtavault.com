<script lang="ts" setup>
import { difficultyColors, difficultyLabels } from '~/utils/resource';

const { $api } = useNuxtApp();

// Only the counts are needed, the other filters would make the page bigger for nothing
const { data: counts } = await useAsyncData('difficulty-counts', () => $api<any>('/resource/filters'), {
  transform: (filters): { value: string; count: number }[] => filters.difficulties,
});

const levels = Object.keys(difficultyLabels) as (keyof typeof difficultyLabels)[];

// The level stays the same if a difficulty without maps is left out
const items = computed(() => levels.map((value, index) => ({ value, level: index + 1, count: counts.value?.find((entry) => entry.value === value)?.count ?? 0 })).filter((item) => item.count > 0));
</script>
<template>
  <section v-if="items.length" class="flex flex-col gap-4" aria-label="Maps by Difficulty">
    <PageDiscoverSectionHeader icon="fas:dial" title="Maps by Difficulty" />

    <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <li v-for="item in items" :key="item.value">
        <NuxtLink
          :to="{ path: '/search', query: { variant: 'map', difficulty: item.value } }"
          class="flex h-full flex-col gap-3 rounded-lg border border-default bg-default p-4 transition-colors hover:border-accented hover:bg-elevated focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span>
            <span class="block font-semibold" :class="difficultyColors[item.value].text">{{ difficultyLabels[item.value] }}</span>
            <span class="text-sm text-muted tabular-nums">{{ item.count.toLocaleString('en-US') }} {{ item.count === 1 ? 'map' : 'maps' }}</span>
          </span>

          <!-- Shows how hard it is compared to the others -->
          <span class="mt-auto flex gap-1" aria-hidden="true">
            <span v-for="level in levels.length" :key="level" class="h-1 flex-1 rounded-full" :class="level <= item.level ? difficultyColors[item.value].dot : 'bg-accented'" />
          </span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
