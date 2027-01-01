<script lang="ts" setup>
defineProps<{ items: { label: string; icon: string; count: number }[] }>();
</script>
<template>
  <ul class="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
    <li v-for="{ label, icon, count } in items" :key="label" class="flex items-center gap-3 rounded-lg bg-elevated px-3.5 py-3 ring ring-default ring-inset">
      <UIcon :name="icon" class="size-5 shrink-0 text-muted" />
      <div class="min-w-0">
        <p class="text-xl leading-tight font-semibold text-highlighted tabular-nums">{{ count.toLocaleString('en-US') }}</p>
        <p class="truncate text-sm text-muted">{{ label }}</p>
      </div>
    </li>
  </ul>
</template>
