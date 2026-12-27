<script lang="ts" setup>
const { $api } = useNuxtApp();

const { data: resources } = await useAsyncData('on-this-day', () => $api<any[]>('/discover/on-this-day'));

const title = computed(() => {
  const [first] = resources.value ?? [];
  if (!first) return '';

  return `On This Day, ${new Date(first.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}`;
});
</script>
<template>
  <PageDiscoverCardRow v-if="resources?.length" icon="fas:calendar-day" :title="title" :items="resources">
    <template #default="{ item }">
      <p class="mb-2 text-sm font-medium text-toned">{{ item.yearsAgo }} {{ item.yearsAgo === 1 ? 'year' : 'years' }} ago</p>
      <ResourceCardVertical :key="item.id" :res="item" />
    </template>
  </PageDiscoverCardRow>
</template>
