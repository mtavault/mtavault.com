<script lang="ts" setup>
const props = defineProps<{
  id: any;
  type: 'map' | 'model' | 'resource';
}>();

const typeLink = {
  map: 'maps',
  model: 'models',
  resource: 'resources',
};
</script>
<template>
  <NuxtLink :to="`/${typeLink[type]}/${id}`">
    <slot />
  </NuxtLink>
</template>
