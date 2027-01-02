<script lang="ts" setup>
defineProps<{
  title: string;
  /** The list this page belongs to */
  back?: { label: string; to: string };
}>();
</script>
<template>
  <!-- A raised surface next to the sidebar, on small screens it fills the page -->
  <UDashboardPanel
    :ui="{
      root: 'overflow-hidden lg:my-2 lg:me-2 lg:min-h-0 lg:rounded-2xl lg:bg-[color-mix(in_oklab,var(--surface-tint)_3%,transparent)] lg:shadow-2xl lg:shadow-black/40 lg:ring lg:ring-default lg:inset-shadow-[0_1px_0_rgb(255_255_255/0.05)]',
    }"
  >
    <template #header>
      <UDashboardNavbar :title="title" :toggle="{ icon: 'fas:bars' }" :ui="{ title: 'text-lg!' }">
        <template #leading>
          <UDashboardSidebarCollapse icon="fas:sidebar" />
          <UButton v-if="back" :to="back.to" icon="fas:arrow-left" color="neutral" variant="ghost" :title="`Back to ${back.label}`" :aria-label="`Back to ${back.label}`" />
        </template>

        <template #right>
          <slot name="actions" />
          <AppHeaderUserMenu />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <AppSanctionNotice />
        <slot />
      </div>
    </template>
  </UDashboardPanel>
</template>
