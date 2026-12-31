<script lang="ts" setup>
const props = defineProps<{ resourceId: string; width: number }>();

/** Always the one of the video, an uploaded thumbnail can show something else */
const resource = computed(() => ({ id: props.resourceId, thumbnailUrl: `/${props.resourceId}/images/yt-thumbnail.webp` }));
</script>
<template>
  <div class="size-full overflow-hidden rounded-lg">
    <ResourceThumbnail :resource="resource" :width="width" alt="" class="size-full object-cover" />
  </div>
</template>
