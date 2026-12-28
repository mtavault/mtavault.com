<script lang="ts" setup>
import type { CollectionPreview } from '~/utils/collection';

const MAX_COLLECTIONS = 6;

const { $api } = useNuxtApp();

const { data: collections } = await useAsyncData('collections', () => $api<CollectionPreview[]>('/collection'));
const newest = computed(() => collections.value?.slice(0, MAX_COLLECTIONS) ?? []);
</script>
<template>
  <section v-if="newest.length" class="flex flex-col gap-4" aria-label="Collections">
    <PageDiscoverSectionHeader icon="fas:layer-group" title="Collections" />

    <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="collection in newest" :key="collection.slug">
        <CollectionCard :collection="collection" />
      </li>
    </ul>
  </section>
</template>
