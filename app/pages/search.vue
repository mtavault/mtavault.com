<script lang="ts" setup>
useSeoMeta({
  title: 'Browse All',
  description: 'Search and filter every map, resource and model on mtavault.',
});
</script>
<template>
  <AppBackdrop />
  <UContainer>
    <PageSearchBrowser url="/resource" />
  </UContainer>
</template>
