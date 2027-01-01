<script lang="ts" setup>
defineProps<{
  to: string;
  icon: string;
  label: string;
  /** Missing if it could not be loaded, null if there is nothing to count */
  count?: number | null;
  warning?: string;
}>();
</script>
<template>
  <NuxtLink :to="to" class="group flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accented">
    <span class="flex size-8 shrink-0 items-center justify-center rounded-md" :class="count === 0 ? 'bg-success/10 text-success' : 'bg-accented text-toned'">
      <UIcon :name="count === 0 ? 'fas:check' : icon" class="size-4" />
    </span>
    <span class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
      <span class="font-medium" :class="count === 0 ? 'text-muted' : 'text-highlighted'">{{ label }}</span>
      <span v-if="warning" class="flex items-center gap-1.5 text-xs text-warning">
        <UIcon name="fas:clock" class="size-3" />
        {{ warning }}
      </span>
    </span>
    <span v-if="count !== null" class="min-w-7 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums" :class="count ? 'bg-primary/20 text-highlighted' : 'text-muted'">{{
      count?.toLocaleString('en-US') ?? '–'
    }}</span>
    <UIcon name="fas:chevron-right" class="size-3 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
  </NuxtLink>
</template>
