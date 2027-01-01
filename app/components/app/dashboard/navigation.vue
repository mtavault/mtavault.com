<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';

defineProps<{ items: NavigationMenuItem[]; collapsed?: boolean }>();

const siteItem = { label: 'Back', icon: 'fas:arrow-left', to: '/' };
</script>
<template>
  <UNavigationMenu
    orientation="vertical"
    :items="[items, [siteItem]]"
    :collapsed="collapsed"
    tooltip
    class="flex-1"
    :ui="{
      root: 'justify-between',
      separator: 'hidden',
      link: 'py-2 data-active:text-highlighted data-active:before:bg-primary/20 data-active:before:bg-linear-to-b data-active:before:from-white/6 data-active:before:to-transparent data-active:before:shadow-md data-active:before:shadow-black/25 data-active:before:ring data-active:before:ring-primary/30 data-active:before:ring-inset',
      linkLeadingIcon: 'size-4 group-data-active:text-primary',
      linkTrailingBadge: 'rounded-full bg-primary/20 px-2 text-highlighted ring-0 tabular-nums',
      label: 'mt-4 text-muted',
    }"
  />
</template>
