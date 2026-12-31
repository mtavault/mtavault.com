<script lang="ts" setup>
defineProps<{
  title: string;
  /** The list this page belongs to */
  back?: { label: string; to: string };
}>();
</script>
<template>
  <UDashboardPanel>
    <template #header>
      <UDashboardNavbar :title="title" :toggle="{ icon: 'fas:bars' }" :ui="{ title: 'text-lg!' }">
        <template v-if="back" #leading>
          <UButton :to="back.to" icon="fas:arrow-left" color="neutral" variant="ghost" :title="`Back to ${back.label}`" :aria-label="`Back to ${back.label}`" />
        </template>

        <template #right>
          <slot name="actions" />
          <AppHeaderUserMenu />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <slot />
      </div>
    </template>
  </UDashboardPanel>
</template>
