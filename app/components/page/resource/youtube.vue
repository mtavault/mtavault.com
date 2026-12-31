<script lang="ts" setup>
import YT from 'youtube-player';

const props = defineProps<{
  id: string;
  autoplay?: boolean;
}>();

const ready = ref(false);

onMounted(() => {
  const player = YT('video', {
    videoId: props.id,
    width: '100%',
    height: '100%',
    playerVars: {
      rel: 0,
      autoplay: props.autoplay ? 1 : 0,
    },
  });

  player.on('ready', async () => {
    ready.value = true;
  });
});
</script>
<template>
  <!-- Has to be painted last: Firefox puts everything painted after a playing video on a separate layer, where translucent colors change -->
  <div class="aspect-video rounded-lg relative z-100">
    <div id="video" class="rounded-lg w-full h-full"></div>
    <Transition name="fade">
      <div class="absolute w-full h-full flex justify-center items-center top-0 left-0 z-20 backdrop-blur-xs rounded-lg" v-if="!ready">
        <Loader />
      </div>
    </Transition>
  </div>
</template>
