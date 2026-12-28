<script lang="ts" setup>
const props = defineProps<{
  id: string;
}>();

const img = useImage();
const videoUrl = computed(() => img(`/${props.id}/images/yt-preview.mp4`, {}, { provider: 'cdn' }));

// Older maps only have the image until their preview is created again
const hasError = ref(false);
watch(videoUrl, () => {
  hasError.value = false;
});
</script>
<template>
  <video v-if="!hasError" :src="videoUrl" muted autoplay loop playsinline disablepictureinpicture aria-hidden="true" @error="hasError = true" />
  <NuxtImg v-else :src="`/${id}/images/yt-preview.webp`" provider="cdn" alt="" />
</template>
