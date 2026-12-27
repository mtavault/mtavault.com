<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { useAuthorRequests } from '~/composables/useAuthorRequests';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Authors', robots: 'noindex' });

const { data: requests } = await useAuthorRequests();

const tabs = computed<NavigationMenuItem[]>(() => [
  { label: 'Requests', to: '/admin/authors', icon: 'fas:inbox', badge: requests.value?.length || undefined, exact: true },
  { label: 'Linked', to: '/admin/authors/linked', icon: 'fas:link' },
  { label: 'Unused', to: '/admin/authors/unused', icon: 'fas:user-slash' },
]);
</script>
<template>
  <AppDashboardPanel title="Authors">
    <AppTabs :items="tabs" />
    <NuxtPage />
  </AppDashboardPanel>
</template>
