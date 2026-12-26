<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
const props = defineProps<{
  /** Resource whose cover colors the page, falls back to a glow in the brand color */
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
    <template v-if="shownId">
      <Transition enter-active-class="transition-opacity duration-1000" enter-from-class="opacity-0" leave-active-class="transition-opacity duration-1000" leave-to-class="opacity-0">
        <div :key="shownId" class="absolute -inset-[12.5%] bg-cover bg-center" :style="{ backgroundImage: coverImage(shownId) }" />
      </Transition>
      <div class="absolute inset-0 bg-linear-to-b from-default/50 from-10% to-default" />
    </template>
    <template v-else>
      <div
        class="absolute inset-0 bg-[radial-gradient(60%_90%_at_15%_0%,color-mix(in_oklab,var(--color-brand-600)_18%,transparent),transparent),radial-gradient(55%_80%_at_90%_0%,color-mix(in_oklab,var(--color-brand-800)_55%,transparent),transparent)]"
      />
      <div class="absolute inset-0 bg-linear-to-b from-default/0 from-10% to-default" />
    </template>
  </div>
</template>
