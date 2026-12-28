<script lang="ts" setup>
import type { TopAuthor } from '~/utils/discover';

const PODIUM_SIZE = 3;

const { $api } = useNuxtApp();

const { data: authors } = await useAsyncData('top-authors', () => $api<TopAuthor[]>('/discover/top-authors'));
</script>
<template>
  <section v-if="authors?.length" class="flex flex-col gap-4" aria-label="Top Authors This Month">
    <PageDiscoverSectionHeader icon="fas:trophy" title="Top Authors This Month" />

    <ol class="grid gap-3 md:grid-cols-3">
      <li v-for="(author, index) in authors" :key="author.id" class="min-w-0">
        <PageDiscoverTopAuthorCard v-if="index < PODIUM_SIZE" :author="author" :place="index + 1" />
        <PageDiscoverTopAuthorRow v-else :author="author" :place="index + 1" />
      </li>
    </ol>
  </section>
</template>
