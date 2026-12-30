<script lang="ts" setup>
import type { Theme, TopAuthor } from '~/utils/discover';
import type { VariantType } from '~/utils/resource';

const { $api } = useNuxtApp();

const useLatest = (type: VariantType) => useAsyncData(`latest-${type}`, () => $api<any[]>(`resource/shelf/latest/${type}`));

// Loaded here instead of in the sections, which start later and would request it a second time
const [{ data: maps }, { data: models }, { data: resources }, { data: anniversaries }, { data: themes }, { data: topAuthors }] = await Promise.all([
  useLatest('map'),
  useLatest('model'),
  useLatest('resource'),
  useAsyncData('on-this-day', () => $api<any[]>('/discover/on-this-day')),
  useAsyncData('themes', () => $api<Theme[]>('/discover/themes')),
  useAsyncData('top-authors', () => $api<TopAuthor[]>('/discover/top-authors')),
]);

/** The sections are part of the page right away, but their scripts only start shortly before they are visible */
const nearby = { rootMargin: '400px' };
</script>
<template>
  <PageDiscoverHero />
  <UContainer>
    <div class="my-16 flex flex-col gap-16">
      <LazyPageDiscoverResourceShelf :hydrate-on-visible="nearby" type="map" title="Maps" popular-by="trending" :latest="maps" />
      <LazyPageDiscoverOnThisDay :hydrate-on-visible="nearby" :resources="anniversaries" />
      <LazyPageDiscoverThemes :hydrate-on-visible="nearby" :themes="themes" />
      <LazyPageDiscoverTopAuthors :hydrate-on-visible="nearby" :authors="topAuthors" />
      <LazyPageDiscoverResourceShelf :hydrate-on-visible="nearby" type="model" title="Models" popular-by="popular" :latest="models" />
      <LazyPageDiscoverResourceShelf :hydrate-on-visible="nearby" type="resource" title="Resources" popular-by="popular" :latest="resources" />
    </div>
  </UContainer>
</template>
