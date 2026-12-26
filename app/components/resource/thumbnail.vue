<script lang="ts" setup>
import { getThumbnailPath, type ThumbnailSource } from '~/utils/thumbnail';

const props = defineProps<{
  resource: ThumbnailSource;
}>();

const path = computed(() => getThumbnailPath(props.resource));

const hasError = ref(false);
watch(path, () => {
  hasError.value = false;
});
</script>
<template>
  <!-- Cuts off the black bars many videos have, uploaded images are shown completely -->
  <LazyNuxtImg v-if="!hasError" :key="path" :src="path" provider="cdn" class="bg-muted" :class="{ 'scale-125': !resource.thumbnail }" @error="hasError = true" />
  <img v-else src="/img/fallback.webp" class="scale-125" />
</template>
