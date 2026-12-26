<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { useAuthorRequests } from '~/composables/useAuthorRequests';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Authors', robots: 'noindex' });

const { data: requests } = await useAuthorRequests();

const tabs = computed<NavigationMenuItem[]>(() => [
  { label: 'Requests', to: '/admin/authors', icon: 'fas:inbox', badge: requests.value?.length || undefined, exact: true },
  { label: 'Linked', to: '/admin/authors/linked', icon: 'fas:link' },
]);
</script>
<template>
  <PageAdminPanel title="Authors">
    <UNavigationMenu :items="tabs" :ui="{ root: 'border-b border-default py-2', item: 'py-0', link: 'px-4 gap-2', linkLabel: 'font-normal' }" />
    <NuxtPage />
  </PageAdminPanel>
</template>
