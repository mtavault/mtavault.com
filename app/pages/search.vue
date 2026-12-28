<script lang="ts" setup>
import { typePlurals } from '~/utils/resource';

const route = useRoute();

const title = computed(() => typePlurals[route.query.variant as keyof typeof typePlurals] ?? 'Browse');

useSeoMeta({
  title,
  description: 'Search and filter every map, model and resource on mtavault.',
});
</script>
<template>
  <AppBackdrop />
  <UContainer>
    <h1 class="pt-4 text-3xl! leading-tight font-bold text-highlighted sm:text-4xl!">{{ title }}</h1>
    <ResourceBrowser url="/resource" />
  </UContainer>
</template>
