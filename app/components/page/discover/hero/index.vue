<script lang="ts" setup>
import type { LatestAward } from '~/utils/award';
import { uploadLink } from '~/utils/links';

const { $api } = useNuxtApp();

const { data } = await useLazyAsyncData<Number>('resource-count', () => $api('resource/count'));
const [{ data: featured }, { data: award }] = await Promise.all([
  useAsyncData<any[]>('featured-resources', () => $api('resource/featured')),
  // The answer is empty as long as nobody has won
  useAsyncData('latest-award', async () => (await $api<LatestAward | undefined>('/award/latest')) || null),
]);

/** Starts with the latest award winners, which are not shown again if they are also featured */
const slides = computed(() => {
  const winners = award.value?.winners.map(({ resource }) => resource) ?? [];
  const winnerIds = new Set(winners.map((resource) => resource.id));
  const others = featured.value?.filter((resource) => !winnerIds.has(resource.id)) ?? [];

  return [...winners.map((resource) => ({ resource, award: award.value })), ...others.map((resource) => ({ resource }))];
});

// The map in view colors the page
const current = ref(0);

const features = [
  { icon: 'fas:shield-check', title: 'Safe & Verified', description: 'Curated, quality resources' },
  { icon: 'fas:bolt', title: 'Up To Date', description: 'The latest releases, all in one place' },
  { icon: 'fas:bullhorn', title: 'Get Seen', description: 'Put your work in front of the community' },
];
</script>
<template>
  <AppBackdrop :resource="slides[current]?.resource" />
  <UContainer class="relative isolate grid gap-10 py-12 lg:grid-cols-2 lg:gap-12 lg:py-16">
    <!-- As high as the carousel, the features end at the same line as its thumbnails -->
    <div class="flex min-w-0 flex-col justify-between gap-8 lg:gap-6">
      <div class="flex flex-col items-start gap-4">
        <span v-if="data" class="inline-flex items-center gap-2 rounded-full bg-elevated px-3 py-1 text-xs font-medium text-toned">
          <span class="size-1.5 rounded-full bg-primary" />
          {{ Number(data).toLocaleString('en-US') }} resources
        </span>

        <!-- Needs the !, the global h1 size would win otherwise -->
        <h1 class="text-[2rem]! leading-tight font-bold text-balance text-highlighted sm:text-[2.7rem]! lg:text-[2rem]! xl:text-[2.7rem]! 2xl:text-[3.3rem]!">
          Maps, models & resources for <span class="text-primary">Multi Theft Auto</span>
        </h1>
        <p class="max-w-lg text-balance text-muted">Discover, share and download the best creations of the San Andreas community.</p>

        <div class="mt-2 flex flex-wrap gap-3">
          <UButton label="Browse" to="/search" icon="fas:objects-column" trailing-icon="fas:arrow-right" variant="solid" size="xxl" />
          <UButton label="Share Your Creation" :to="uploadLink.to" icon="fas:cloud-arrow-up" color="neutral" size="xxl" />
        </div>
      </div>

      <PageDiscoverHeroVotes />

      <ul class="grid gap-x-6 gap-y-4 border-t border-default pt-5 sm:grid-cols-3 lg:max-xl:gap-x-4">
        <li v-for="feature in features" :key="feature.title">
          <p class="flex items-center gap-2 text-sm font-semibold text-highlighted">
            <UIcon :name="feature.icon" class="size-4 shrink-0 text-primary" />
            {{ feature.title }}
          </p>
          <p class="mt-1 text-xs text-pretty text-muted">{{ feature.description }}</p>
        </li>
      </ul>
    </div>

    <PageDiscoverHeroCarousel v-if="slides.length" v-model="current" :items="slides" class="min-w-0 self-center" />
  </UContainer>
</template>
