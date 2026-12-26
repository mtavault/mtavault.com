<script lang="ts" setup>
import { typePaths, type VariantType } from '~/utils/resource';

const props = defineProps<{
  id: any;
  type: VariantType;
}>();
</script>
<template>
  <NuxtLink :to="`/${typePaths[type]}/${id}`">
    <slot />
  </NuxtLink>
</template>
