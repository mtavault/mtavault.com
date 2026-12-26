<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';

defineProps<{ items: NavigationMenuItem[] }>();
</script>
<template>
  <UNavigationMenu
    :items="items"
    color="neutral"
    :ui="{
      root: 'rounded-lg border border-default bg-elevated p-1 max-sm:*:w-full',
      list: 'gap-1 max-sm:w-full',
      item: 'py-0 max-sm:flex-auto',
      link: 'justify-center gap-2 px-2.5 py-2 transition-colors before:rounded-md before:transition-colors aria-[current=page]:before:bg-accented aria-[current=page]:before:shadow-sm aria-[current=page]:before:shadow-black/20 sm:px-4',
      linkLeadingIcon: 'size-4 text-current transition-colors group-aria-[current=page]:text-primary max-sm:hidden',
      linkTrailing: 'ms-0',
    }"
  />
</template>
