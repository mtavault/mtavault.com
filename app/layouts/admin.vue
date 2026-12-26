<template>
  <UDashboardGroup :persistent="false" unit="rem" class="glass isolate">
    <AppBackdrop />

    <UDashboardSidebar collapsible :default-size="16" :toggle="{ icon: 'fas:xmark' }" :ui="{ footer: 'border-t border-default max-lg:hidden' }">
      <template #header="{ collapsed }">
        <NuxtLink to="/admin" aria-label="Admin overview" class="flex items-center">
          <img :src="collapsed ? '/img/logo.webp' : '/img/logo-full.webp'" alt="" class="w-auto" :class="collapsed ? 'h-5' : 'h-8'" />
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <PageAdminSidebar :collapsed="collapsed" />
      </template>

      <template #footer="{ collapsed, collapse }">
        <UButton icon="fas:sidebar" color="neutral" variant="ghost" :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" :aria-expanded="!collapsed" @click="collapse?.(!collapsed)" />
      </template>
    </UDashboardSidebar>

    <NuxtPage />
  </UDashboardGroup>
</template>
