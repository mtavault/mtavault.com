<script lang="ts" setup>
const route = useRoute();
const { data } = await useResource(computed(() => route.params.id as string));
</script>
<template>
  <div class="flex flex-col gap-4">
    <!-- Whoever sees it in 3D also has the files, so it needs the same permissions as the download -->
    <ModelViewer v-if="data.isDownloadable || data.canEdit" :files-url="`/resource/${data.id}/files`" />
    <PageResourceVideo :video-id="data.videoID" />
    <PageResourceDescription v-if="data.content" :content="data.content" />
    <PageResourceComments v-if="data.hasCommentsEnabled" :resource-id="data.id" />
  </div>
</template>
