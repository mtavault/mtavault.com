<script lang="ts" setup>
const props = defineProps<{ videoId?: string | null }>();

// The page stays alive in the background, where a new player can't find its element
const shownID = ref(props.videoId);
onActivated(() => {
  shownID.value = props.videoId;
});
</script>
<template>
  <!-- The key replaces the player when the video was changed -->
  <Youtube v-if="shownID" :id="shownID" :key="shownID" class="aspect-video w-full rounded-lg" />
</template>
