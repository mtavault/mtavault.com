<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { useAdminSections } from '~/composables/useAdminSections';
import { useAuthorRequests } from '~/composables/useAuthorRequests';
import { usePendingUploads } from '~/composables/usePendingUploads';

defineProps<{
  collapsed?: boolean;
}>();

const sections = useAdminSections();
const { data: authorRequests } = useAuthorRequests();
const { data: uploads } = usePendingUploads();

const badges = computed<Record<string, number | undefined>>(() => ({
  '/admin/authors': authorRequests.value?.length,
  '/admin/uploads': uploads.value?.total,
}));

const items = computed<NavigationMenuItem[]>(() => [
  { label: 'Overview', icon: 'fas:gauge-high', to: '/admin', exact: true },
  ...sections.value.map(({ label, icon, to }) => ({ label, icon, to, badge: badges.value[to] || undefined })),
]);
</script>
<template>
  <AppDashboardNavigation :items="items" :collapsed="collapsed" />
</template>
