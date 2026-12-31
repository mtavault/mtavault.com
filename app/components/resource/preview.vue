<script lang="ts" setup>
import { useMissingFiles } from '~/composables/useMissingFiles';

defineProps<{
  /** `previewUrl` from the API */
  src: string;
  /** `previewUrlAlt` from the API */
  image: string;
}>();

const { isMissing, markMissing } = useMissingFiles();
</script>
<template>
  <video v-if="!isMissing(src)" :src="src" muted autoplay loop playsinline disablepictureinpicture aria-hidden="true" @error="markMissing(src)" />
  <!-- Not every upload has the video, or can play it. Without any preview, the thumbnail behind it stays visible. -->
  <NuxtImg v-else-if="!isMissing(image)" :src="image" provider="cdn" alt="" @error="markMissing(image)" />
</template>
