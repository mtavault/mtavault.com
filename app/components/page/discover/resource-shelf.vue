<script lang="ts" setup>
import { vAutoAnimate } from '@formkit/auto-animate';
const props = defineProps<{
  resourceVariant: 'map' | 'model' | 'resource';
  sortVariant: 'latest' | 'popular' | 'trending';
}>();

const { $api } = useNuxtApp();

const { data, refresh } = await useAsyncData(`${props.sortVariant}-${props.resourceVariant}`, () => $api(`resource/shelf/${props.sortVariant}/${props.resourceVariant}`));

const page = ref(1);

const pageItems = computed(() => {
  const itemList = data.value;
  return itemList.slice((page.value - 1) * 4, page.value * 4);
});

// The names of the same orders on the browse page
const searchSort = { latest: 'latest', popular: 'popular', trending: 'popular-month' };

const headers = {
  latest: {
    map: 'Latest Maps',
    model: 'Latest Models',
    resource: 'Latest Resources',
  },
  popular: {
    map: 'Popular Maps',
    model: 'Popular Models',
    resource: 'Popular Resources',
  },
  trending: {
    map: 'Recently Popular Maps',
    model: 'Recently Popular Models',
    resource: 'Recently Popular Resources',
  },
};
</script>
<template>
  <div class="flex flex-col gap-4" v-if="data?.length">
    <div class="flex justify-between">
      <div class="flex items-center gap-2">
        <UIcon :name="sortVariant === 'latest' ? 'fas:clock' : 'fas:fire'" class="size-5 text-primary" />
        <h4 class="mr-2">{{ headers[sortVariant][resourceVariant] }}</h4>
        <UButton label="View All" :to="`search?variant=${resourceVariant}&sortBy=${searchSort[sortVariant]}`" color="neutral" />
      </div>
      <UPagination v-model:page="page" :items-per-page="4" :total="data?.length || 0" size="sm" variant="soft" :ui="{ root: 'max-md:hidden' }">
        <template #item><div /></template>
        <template #first><div /></template>
        <template #last><div /></template>
      </UPagination>
    </div>
    <div
      class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 max-md:grid-flow-col max-md:grid-cols-[unset] max-md:auto-cols-[80%] max-md:overflow-x-auto max-md:overflow-y-hidden max-md:items-start max-md:pb-4 max-md:snap-x max-md:snap-mandatory"
      v-auto-animate
    >
      <template :key="item.id" v-for="item in pageItems">
        <ResourceCardVertical :res="item" class="max-md:snap-start" />
      </template>
    </div>
  </div>
</template>
