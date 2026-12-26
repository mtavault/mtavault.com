<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
const props = defineProps<{
  /** Resource whose cover colors the page, falls back to a dark navy */
  resourceId?: string;
}>();

const { coverUrl, coverImage } = useBlurredCover();

// Load the next cover before fading to it, otherwise the fallback flashes up
const shownId = ref(props.resourceId);
watch(
  () => props.resourceId,
  (id) => {
    if (!id) return (shownId.value = id);
    const image = new Image();
    image.onload = image.onerror = () => {
      if (id === props.resourceId) shownId.value = id;
    };
    image.src = coverUrl(id);
  },
);
</script>
<template>
  <div class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-256 max-h-screen overflow-hidden" aria-hidden="true">
    <Transition v-if="shownId" enter-active-class="transition-opacity duration-1000" enter-from-class="opacity-0" leave-active-class="transition-opacity duration-1000" leave-to-class="opacity-0">
      <div :key="shownId" class="absolute -inset-[12.5%] bg-cover bg-center" :style="{ backgroundImage: coverImage(shownId) }" />
    </Transition>
    <div v-else class="absolute inset-0 bg-[#1d293c] bg-[radial-gradient(50%_50%_at_52%_30%,#2f2e51,transparent)]" />

    <div class="absolute inset-0 bg-linear-to-b from-default/50 from-10% to-default" />
  </div>
</template>
