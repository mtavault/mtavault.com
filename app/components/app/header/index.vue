<script lang="ts" setup>
const navItems = computed(() => [
  {
    label: 'Discover',
    to: '/',
    icon: 'fas:house',
    exact: true,
  },
  {
    label: 'Browse All',
    to: '/search',
    icon: 'fas:magnifying-glass',
  },
]);
</script>
<template>
  <UHeader>
    <template #left>
      <AppHeaderLogo />
    </template>

    <UNavigationMenu variant="pill" highlight :items="navItems" />

    <template #body>
      <UNavigationMenu orientation="vertical" :items="navItems" />
    </template>

    <template #right>
      <UButton to="/create" icon="fas:plus" variant="ghost" />
      <AppHeaderUserMenu />
    </template>
  </UHeader>
</template>
