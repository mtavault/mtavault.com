<script lang="ts" setup>
defineProps<{ title: string; field: string; text: string }>();
</script>
<template>
  <li class="flex flex-col overflow-hidden rounded-lg border border-default bg-elevated">
    <div class="relative flex aspect-video items-center justify-center overflow-hidden border-b border-default bg-muted/70">
      <slot />
    </div>

    <div class="flex flex-col gap-1.5 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-base! font-semibold text-highlighted">{{ title }}</h3>
        <code class="rounded bg-accented px-1.5 py-0.5 text-xs text-brand-300">{{ field }}</code>
      </div>
      <PageDocsText :text="text" class="text-sm text-toned" />
    </div>
  </li>
</template>
