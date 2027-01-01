<script lang="ts" setup>
defineProps<{ name: string; authors: string[]; details: string }>();
</script>
<template>
  <div class="min-w-0 wrap-anywhere">
    <p class="text-lg leading-snug font-semibold text-highlighted">{{ name || 'No name yet' }}</p>
    <p class="text-sm text-muted">{{ authors.join(', ') || 'No author yet' }}</p>
    <p v-if="details" class="mt-2 text-sm">{{ details }}</p>
  </div>
</template>
