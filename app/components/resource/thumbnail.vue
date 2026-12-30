<script lang="ts" setup>
import { useMissingFiles } from '~/composables/useMissingFiles';
import { getThumbnailPath, type ThumbnailSource } from '~/utils/thumbnail';

const props = defineProps<{
  resource: ThumbnailSource;
}>();

const { isMissing, markMissing } = useMissingFiles();

const path = computed(() => getThumbnailPath(props.resource));
</script>
<template>
  <!-- Cuts off the black bars many videos have, uploaded images are shown completely -->
  <LazyNuxtImg v-if="!isMissing(path)" :key="path" :src="path" provider="cdn" loading="lazy" class="bg-muted" :class="{ 'scale-125': !resource.thumbnail }" @error="markMissing(path)" />
  <img v-else src="/img/fallback.webp" class="scale-125" />
</template>
