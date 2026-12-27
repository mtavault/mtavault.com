<script lang="ts" setup>
defineProps<{ hasMore: boolean; isLoading: boolean; hasFailed: boolean; label: string }>();

const emit = defineEmits<{ load: [] }>();
</script>
<template>
  <Loader v-if="isLoading" class="self-center" role="status" aria-label="Loading comments" />
  <div v-else-if="hasFailed" class="flex flex-wrap items-center gap-2 text-sm text-muted" role="alert">
    Could not load the comments.
    <UButton label="Try again" color="neutral" size="sm" @click="emit('load')" />
  </div>
  <UButton v-else-if="hasMore" :label="label" color="neutral" size="sm" class="self-center" @click="emit('load')" />
</template>
