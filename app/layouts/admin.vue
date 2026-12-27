<template>
  <AppDashboard home="/admin" home-label="Admin overview">
    <template #sidebar="{ collapsed }">
      <PageAdminSidebar :collapsed="collapsed" />
    </template>

    <NuxtPage />
  </AppDashboard>
</template>
