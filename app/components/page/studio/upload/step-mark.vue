<script lang="ts" setup>
defineProps<{ isDone: boolean; isLoading?: boolean }>();
</script>
<template>
  <UIcon v-if="isLoading" name="fas:spinner-third" class="size-5 shrink-0 animate-spin text-muted" />
  <UIcon v-else-if="isDone" name="fas:circle-check" class="size-5 shrink-0 text-success" />
  <span v-else class="size-5 shrink-0 rounded-full border-2 border-accented" />
</template>
