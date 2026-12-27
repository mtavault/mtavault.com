<script lang="ts" setup>
defineProps<{
  /** Where the logo leads to */
  home: string;
  homeLabel: string;
}>();

/** Only for the menu on small screens */
const isOpen = ref(false);
</script>
<template>
  <UDashboardGroup :persistent="false" unit="rem" class="glass isolate">
    <AppBackdrop />

    <UDashboardSidebar v-model:open="isOpen" collapsible :default-size="16" :toggle="{ icon: 'fas:xmark' }" :ui="{ footer: 'border-t border-default max-lg:hidden' }">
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

      <template #footer="{ collapsed, collapse }">
        <UButton icon="fas:sidebar" color="neutral" variant="ghost" :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" :aria-expanded="!collapsed" @click="collapse?.(!collapsed)" />
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
