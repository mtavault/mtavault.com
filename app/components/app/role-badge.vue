<script lang="ts" setup>
// The text stays white, not every color would be readable
defineProps<{
  role: { name: string; icon?: string | null; color?: string | null };
}>();
</script>
<template>
  <span
    class="inline-flex max-w-full items-center gap-1.5 rounded-full bg-(--role-color)/20 px-2.5 py-1 text-xs font-medium text-highlighted ring ring-(--role-color)/40 ring-inset"
    :style="{ '--role-color': role.color || 'var(--ui-primary)' }"
  >
    <UIcon v-if="role.icon" :name="role.icon" class="size-3 shrink-0 text-(--role-color)" />
    <span class="truncate">{{ role.name }}</span>
  </span>
</template>
