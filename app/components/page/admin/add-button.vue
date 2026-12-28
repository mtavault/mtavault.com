<script lang="ts" setup>
defineProps<{
  /** What is added */
  name: string;
  isAdded: boolean;
  disabled?: boolean;
}>();
</script>
<template>
  <UButton
    :label="isAdded ? 'Added' : 'Add'"
    :icon="isAdded ? 'fas:check' : 'fas:plus'"
    color="neutral"
    size="sm"
    :disabled="disabled || isAdded"
    :aria-label="isAdded ? `${name} is added` : `Add ${name}`"
  />
</template>
