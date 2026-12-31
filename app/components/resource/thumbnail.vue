<script lang="ts" setup>
import { useMissingFiles } from '~/composables/useMissingFiles';
import type { ThumbnailSource } from '~/utils/thumbnail';

const props = defineProps<{
  resource: ThumbnailSource;
}>();

const { isMissing, markMissing } = useMissingFiles();

const url = computed(() => props.resource.thumbnailUrl);
</script>
<template>
  <!-- Cuts off the black bars many videos have, uploaded images are shown completely -->
  <LazyNuxtImg v-if="url && !isMissing(url)" :key="url" :src="url" provider="cdn" loading="lazy" class="bg-muted" :class="{ 'scale-125': !resource.thumbnail }" @error="markMissing(url)" />
  <img v-else src="/img/fallback.webp" class="scale-125" />
</template>
