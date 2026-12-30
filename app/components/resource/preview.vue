<script lang="ts" setup>
import { useMissingFiles } from '~/composables/useMissingFiles';

const props = defineProps<{
  id: string;
}>();

const img = useImage();
const { isMissing, markMissing } = useMissingFiles();

const videoPath = computed(() => `/${props.id}/images/yt-preview.mp4`);
const imagePath = computed(() => `/${props.id}/images/yt-preview.webp`);
</script>
<template>
  <video v-if="!isMissing(videoPath)" :src="img(videoPath, {}, { provider: 'cdn' })" muted autoplay loop playsinline disablepictureinpicture aria-hidden="true" @error="markMissing(videoPath)" />
  <!-- Older maps only have the image until their preview is created again. Without any preview, the thumbnail behind it stays visible. -->
  <NuxtImg v-else-if="!isMissing(imagePath)" :src="imagePath" provider="cdn" alt="" @error="markMissing(imagePath)" />
</template>
