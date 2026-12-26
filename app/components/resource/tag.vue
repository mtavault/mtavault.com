<script lang="ts" setup>
const props = defineProps<{
  tag: string;
  /** Given out by the team */
  isSpecial?: boolean;
}>();

const link = computed(() => ({ path: '/search', query: { tags: props.tag } }));
</script>
<template>
  <ULink
    raw
    :to="link"
    :title="`Show everything tagged ${tag}`"
    class="group/tag inline-flex min-w-0 max-w-48 items-center gap-1 rounded-full px-2.5 py-0.5 align-middle text-xs font-medium transition-colors"
    :class="isSpecial ? 'bg-amber-400/15 text-amber-200 ring ring-amber-400/40 ring-inset hover:bg-amber-400 hover:text-amber-950' : 'bg-elevated text-toned hover:bg-primary hover:text-white'"
  >
    <UIcon v-if="isSpecial" name="fas:crown" class="size-3 shrink-0" />
    <span v-else class="text-dimmed transition-colors group-hover/tag:text-white/70" aria-hidden="true">#</span>
    <span class="truncate">{{ tag }}</span>
  </ULink>
</template>
