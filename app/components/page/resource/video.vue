<script lang="ts" setup>
defineProps<{ videoId?: string | null }>();
</script>
<template>
  <!-- The key replaces the player when the video was changed -->
  <PageResourceYoutube v-if="videoId" :id="videoId" :key="videoId" class="aspect-video w-full rounded-lg" />
</template>
