<script lang="ts" setup>
import { useResource } from '~/composables/useResource';

const route = useRoute();

const { data } = await useResource(route.params.id as string);
</script>
<template>
  <ResourceFilesBrowser :resource="data" />
</template>
