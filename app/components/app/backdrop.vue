<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import type { ThumbnailSource } from '~/utils/thumbnail';

const props = defineProps<{
  /** Resource whose cover colors the page, falls back to a dark navy */
  resource?: ThumbnailSource;
}>();

const { coverUrl, coverImage } = useBlurredCover();

// Load the next cover before fading to it, otherwise the fallback flashes up
const shown = shallowRef(props.resource);
watch(
  () => props.resource,
  (resource) => {
    const url = resource && coverUrl(resource);
    if (!url) {
      shown.value = resource;
      return;
    }

    const image = new Image();
    image.onload = image.onerror = () => {
      if (resource === props.resource) shown.value = resource;
    };
    image.src = url;
  },
);
</script>
<template>
  <div class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-256 max-h-screen overflow-hidden" aria-hidden="true">
    <Transition v-if="shown" enter-active-class="transition-opacity duration-1000" enter-from-class="opacity-0" leave-active-class="transition-opacity duration-1000" leave-to-class="opacity-0">
      <div :key="coverUrl(shown) ?? 'none'" class="absolute -inset-[12.5%] bg-cover bg-center" :style="{ backgroundImage: coverImage(shown) }" />
    </Transition>
    <div v-else class="absolute inset-0 bg-[#1d293c] bg-[radial-gradient(50%_50%_at_52%_30%,#2f2e51,transparent)]" />

    <div class="absolute inset-0 bg-linear-to-b from-default/50 from-10% to-default" />
  </div>
</template>
