<script lang="ts" setup>
defineProps<{
  icon: string;
  title: string;
}>();
</script>
<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
    <div class="flex items-center gap-3">
      <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
        <UIcon :name="icon" class="size-4.5" />
      </span>
      <!-- Needs the !, the global h2 size would win otherwise -->
      <h2 class="text-xl! font-semibold text-highlighted">{{ title }}</h2>
    </div>

    <slot />
  </div>
</template>
