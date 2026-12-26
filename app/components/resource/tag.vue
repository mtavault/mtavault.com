<script lang="ts" setup>
const props = defineProps<{
  tag: string;
}>();

const link = computed(() => ({ path: '/search', query: { tags: props.tag } }));
</script>
<template>
  <ULink
    raw
    :to="link"
    :title="`Show everything tagged ${tag}`"
    class="group/tag inline-flex min-w-0 max-w-48 items-center gap-1 rounded-full bg-elevated px-2.5 py-0.5 align-middle text-xs font-medium text-toned transition-colors hover:bg-primary hover:text-white"
  >
    <span class="text-dimmed transition-colors group-hover/tag:text-white/70" aria-hidden="true">#</span>
    <span class="truncate">{{ tag }}</span>
  </ULink>
</template>
