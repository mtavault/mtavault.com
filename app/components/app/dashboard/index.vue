<script lang="ts" setup>
defineProps<{
  /** Where the logo leads to */
  home: string;
  homeLabel: string;
}>();

/** Only for the menu on small screens */
const isOpen = ref(false);

/** Gives everything inside more depth than on the rest of the website */
const theme = {
  pageCard: {
    root: 'raised rounded-xl',
    // Cards next to each other have the same height, which would pull the rows apart
    container: 'lg:content-start',
    leading: 'size-9 justify-center rounded-md bg-primary/15',
    leadingIcon: 'size-4.5',
  },
  empty: { root: 'raised rounded-xl' },
};
</script>
<template>
  <UDashboardGroup :persistent="false" unit="rem" class="glass isolate">
    <AppBackdrop />

    <UDashboardSidebar v-model:open="isOpen" collapsible :default-size="16" :toggle="{ icon: 'fas:xmark' }" :ui="{ root: 'border-e-0 pt-2', body: 'pb-4' }">
      <template #header="{ collapsed }">
        <NuxtLink :to="home" :aria-label="homeLabel" class="flex items-center">
          <img :src="collapsed ? '/img/logo.webp' : '/img/logo-full.webp'" alt="" class="w-auto" :class="collapsed ? 'h-5' : 'h-8'" />
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <!-- It also has to close if unsaved changes keep the page open, the warning is behind it -->
        <div class="contents" @click="isOpen = false">
          <slot name="sidebar" :collapsed="collapsed" />
        </div>
      </template>
    </UDashboardSidebar>

    <UTheme :ui="theme">
      <slot />
    </UTheme>
  </UDashboardGroup>
</template>
