<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { useAdminSections } from '~/composables/useAdminSections';
import { useAuthorRequests } from '~/composables/useAuthorRequests';
import { useCommentReports } from '~/composables/useCommentReports';
import { usePendingUploads } from '~/composables/usePendingUploads';
import { useReports } from '~/composables/useReports';
import { getRecentErrors, useSystemHealth } from '~/composables/useSystemHealth';
import { getActiveVisitors, useUnusualVisitors } from '~/composables/useUnusualVisitors';
import { getSystemProblems } from '~/utils/system';

defineProps<{
  collapsed?: boolean;
}>();

const sections = useAdminSections();
const canOpen = (path: string) => sections.value.some((section) => section.to === path);

// The API refuses the numbers of sections that can't be opened
const authorRequests = canOpen('/admin/authors') ? useAuthorRequests().data : undefined;
const uploads = canOpen('/admin/uploads') ? usePendingUploads().data : undefined;
const reports = canOpen('/admin/reports') ? useReports().data : undefined;
const comments = canOpen('/admin/comments') ? useCommentReports().data : undefined;
const visitors = canOpen('/admin/abuse') ? useUnusualVisitors().data : undefined;
const health = canOpen('/admin/system') ? useSystemHealth().data : undefined;

const badges = computed<Record<string, number | undefined>>(() => ({
  '/admin/authors': authorRequests?.value?.length,
  '/admin/uploads': uploads?.value?.total,
  '/admin/reports': reports?.value?.length,
  '/admin/comments': comments?.value?.length,
  '/admin/abuse': getActiveVisitors(visitors?.value).length,
  '/admin/system': health?.value ? getSystemProblems(health.value).length + getRecentErrors(health.value).length : undefined,
}));

/** Groups without a section that can be opened are left out */
const groups = computed(() => [...new Set(sections.value.map(({ group }) => group))]);

const getGroupItems = (group: string): NavigationMenuItem[] => [
  { label: group, type: 'label' },
  ...sections.value.filter((section) => section.group === group).map(({ label, icon, to }) => ({ label, icon, to, badge: badges.value[to] || undefined })),
];

const items = computed<NavigationMenuItem[]>(() => [{ label: 'Overview', icon: 'fas:gauge-high', to: '/admin', exact: true }, ...groups.value.flatMap(getGroupItems)]);
</script>
<template>
  <AppDashboardNavigation :items="items" :collapsed="collapsed" />
</template>
