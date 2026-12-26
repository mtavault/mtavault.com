<script lang="ts" setup>
defineProps<{ icon: string; title: string; description: string }>();
</script>
<template>
  <!-- The icon is as big as the images in the lists below, so the title lines up with their names -->
  <div class="flex items-center gap-2.5 border-b border-default pb-3">
    <div class="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
      <UIcon :name="icon" class="size-5" />
    </div>

    <div class="min-w-0 flex-1">
      <div class="truncate leading-snug font-semibold text-highlighted">{{ title }}</div>
      <div class="truncate text-xs text-muted tabular-nums">{{ description }}</div>
    </div>
  </div>
</template>
