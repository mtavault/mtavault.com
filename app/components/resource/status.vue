<script lang="ts" setup>
defineProps<{
  res: { isPublished?: boolean; isPrivate?: boolean };
  /** For lists */
  compact?: boolean;
}>();
</script>
<template>
  <UBadge
    v-if="res.isPublished === false"
    :label="compact ? 'Waiting' : 'Waiting for approval'"
    :title="compact ? 'Waiting for approval' : undefined"
    icon="fas:clock"
    color="info"
    variant="soft"
    :size="compact ? 'sm' : undefined"
    class="shrink-0 rounded-full"
    :class="compact ? 'px-2' : 'px-2.5'"
  />
  <UBadge v-if="res.isPrivate" label="Private" icon="fas:lock" color="warning" variant="soft" :size="compact ? 'sm' : undefined" class="shrink-0 rounded-full" :class="compact ? 'px-2' : 'px-2.5'" />
</template>
