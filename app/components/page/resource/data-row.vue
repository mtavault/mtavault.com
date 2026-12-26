<script lang="ts" setup>
defineProps<{ icon: string; label: string }>();
</script>
<template>
  <div class="flex items-start justify-between gap-4 py-2.5">
    <dt class="flex shrink-0 items-center gap-2.5 text-muted">
      <UIcon :name="icon" class="size-4 shrink-0" />
      {{ label }}
    </dt>
    <dd class="min-w-0 text-right font-medium text-highlighted wrap-break-word">
      <slot />
    </dd>
  </div>
</template>
