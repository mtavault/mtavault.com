<script lang="ts" setup>
import { useDiscordLogin } from '~/composables/useDiscordLogin';
import { useUserSession } from '~/composables/useUserSession';

const { loggedIn } = useUserSession();
const login = useDiscordLogin();
</script>
<template>
  <AppDashboard home="/studio" home-label="Studio">
    <template #sidebar="{ collapsed }">
      <PageStudioSidebar :collapsed="collapsed" />
    </template>

    <NuxtPage v-if="loggedIn" />
    <AppDashboardPanel v-else title="Studio">
      <UEmpty
        icon="fas:cloud-arrow-up"
        title="Log in to upload"
        description="Your uploads are linked to your account, so you can edit them later."
        :actions="[{ label: 'Log in with Discord', icon: 'fab:discord', variant: 'solid', onClick: login }]"
      />
    </AppDashboardPanel>
  </AppDashboard>
</template>
