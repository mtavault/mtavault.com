<script lang="ts" setup>
const route = useRoute();
const { data } = await useResource(computed(() => route.params.id as string));
</script>
<template>
  <div class="flex flex-col gap-4">
    <PageResourceVideo :video-id="data.videoID" />
    <PageResourceDescription v-if="data.content" :content="data.content" />
    <PageResourceComments v-if="data.hasCommentsEnabled" :resource-id="data.id" />
  </div>
</template>
