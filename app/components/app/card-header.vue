<script lang="ts" setup>
defineProps<{ icon: string; title: string; description?: string }>();
</script>
<template>
  <!-- The icon is as big as the images in lists, so the title lines up with their names -->
  <div class="flex flex-wrap items-center gap-x-2.5 gap-y-3 border-b border-default pb-3">
    <div class="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
      <UIcon :name="icon" class="size-5" />
    </div>

    <div class="min-w-0 flex-1">
      <!-- Needs the !, the global h2 size would win otherwise -->
      <h2 class="truncate text-base! leading-snug font-semibold text-highlighted">{{ title }}</h2>
      <p v-if="description" class="truncate text-xs text-muted tabular-nums">{{ description }}</p>
    </div>

    <slot />
  </div>
</template>
