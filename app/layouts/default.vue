<template>
  <div class="min-h-screen flex flex-col">
    <AppAnnouncement />
    <AppHeader />

    <UMain class="glass flex-1 min-h-0">
      <UContainer class="pt-4 empty:hidden"><AppSanctionNotice /></UContainer>
      <NuxtPage />
    </UMain>

    <AppFooter />
  </div>
</template>
