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
    :ui="{ root: 'justify-between', separator: 'hidden', link: 'py-2', linkLeadingIcon: 'size-4', label: 'mt-4 text-muted' }"
  />
</template>
