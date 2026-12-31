<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { uploadLink } from '~/utils/links';

defineProps<{ collapsed?: boolean }>();

const route = useRoute();

const items = computed<NavigationMenuItem[]>(() => [
  { label: 'Overview', icon: 'fas:gauge-high', to: '/studio', exact: true },
  // Also while one of the uploads is open
  { label: 'Content', icon: 'fas:layer-group', to: '/studio/content', active: route.path.startsWith('/studio/content') },
  { label: 'Author Names', icon: 'fas:user-pen', to: '/studio/authors' },
  { label: 'Connections', icon: 'fas:link', to: '/studio/connections' },
  uploadLink,
]);
</script>
<template>
  <AppDashboardNavigation :items="items" :collapsed="collapsed" />
</template>
