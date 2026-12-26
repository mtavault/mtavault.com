<script lang="ts" setup>
const route = useRoute();
const { data } = await useResource(computed(() => route.params.id as string));
</script>
<template>
  <div class="flex flex-col gap-4">
    <div class="aspect-video border border-default rounded-lg">3d scene</div>
    <PageResourceVideo :video-id="data.videoID" />
    <PageResourceDescription v-if="data.content" :content="data.content" />
  </div>
</template>
