<script lang="ts" setup>
import type { AwardFinal } from '~/utils/award';

/** On a winner of a month that also won the year */
defineProps<{
  final: AwardFinal;
  /** Only the icon, for a picture that has no space for the name */
  isSmall?: boolean;
}>();
</script>
<template>
  <!-- Above the link of the card -->
  <NuxtLink
    :to="`/awards/${final.slug}`"
    :title="final.name"
    :aria-label="final.name"
    class="relative z-40 inline-flex h-6 items-center gap-1.5 rounded-md bg-black/65 px-2 text-xs font-medium text-white transition-colors hover:bg-black/85"
  >
    <UIcon :name="final.icon || 'fas:award'" class="size-3 shrink-0" :style="{ color: final.color || 'var(--ui-primary)' }" />
    <template v-if="!isSmall">{{ final.name }}</template>
  </NuxtLink>
</template>
