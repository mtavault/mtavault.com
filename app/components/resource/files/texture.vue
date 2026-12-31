<script lang="ts" setup>
import type { TextureImage } from '~/utils/model/txd';

const props = defineProps<{ image: TextureImage; name: string }>();

const canvas = useTemplateRef('canvas');

const draw = () => {
  const { width, height, pixels } = props.image;
  canvas.value?.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
};

onMounted(draw);
watch(() => props.image, draw, { flush: 'post' });
</script>
<template>
  <canvas
    ref="canvas"
    :width="image.width"
    :height="image.height"
    role="img"
    :aria-label="name"
    class="max-h-full max-w-full bg-[repeating-conic-gradient(#3a3f52_0_25%,#2a2e3d_0_50%)] bg-size-[16px_16px] object-contain"
  />
</template>
