<script lang="ts" setup>
defineProps<{ title: string }>();

const emit = defineEmits<{ retry: [] }>();
</script>
<template>
  <UEmpty icon="fas:triangle-exclamation" :title="title" description="Something went wrong while loading. Please try again." :actions="[{ label: 'Try again', onClick: () => emit('retry') }]" />
</template>
