<script lang="ts" setup>
defineProps<{
  title: string;
}>();
</script>
<template>
  <UDashboardPanel>
    <template #header>
      <UDashboardNavbar :title="title" :toggle="{ icon: 'fas:bars' }" :ui="{ title: 'text-lg!' }">
        <template #right>
          <slot name="actions" />
          <AppHeaderUserMenu />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <slot />
      </div>
    </template>
  </UDashboardPanel>
</template>
