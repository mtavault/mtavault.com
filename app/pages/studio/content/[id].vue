<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import type { NavigationMenuItem } from '@nuxt/ui';
import { typePaths, type VariantType } from '~/utils/resource';
import { useResource } from '~/composables/useResource';

// Another upload needs a fresh form, switching tabs does not
definePageMeta({ layout: 'studio', key: (route) => `studio-${route.params.id}` });

const route = useRoute();
const ability = useAbility();
const { data, error } = await useResource(route.params.id as string);

if (error.value || !data.value) {
  // Only the page of the upload says why it was removed
  const status = error.value?.statusCode === 410 ? 404 : (error.value?.statusCode ?? 404);

  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Upload not found' : 'Could not load this upload',
    fatal: true,
  });
}

if (!data.value.canEdit) throw createError({ statusCode: 403, statusMessage: 'Not allowed', fatal: true });

useSeoMeta({ title: () => data.value.name, robots: 'noindex' });

const pageLink = computed(() => `/${typePaths[data.value.type as VariantType]}/${data.value.sfu || data.value.id}`);

const tabs: NavigationMenuItem[] = [
  { label: 'Details', to: `/studio/content/${route.params.id}`, icon: 'fas:pen', exact: true },
  { label: 'Versions', to: `/studio/content/${route.params.id}/versions`, icon: 'fas:clock-rotate-left' },
  { label: 'Statistics', to: `/studio/content/${route.params.id}/statistics`, icon: 'fas:chart-column' },
  { label: 'Files', to: `/studio/content/${route.params.id}/files`, icon: 'fas:folder-open' },
  // Only for administrators
  ...(ability.can('manage', data.value.type) ? [{ label: 'Changes', to: `/studio/content/${route.params.id}/changes`, icon: 'fas:list-check' }] : []),
];
</script>
<template>
  <AppDashboardPanel :title="data.name" :back="{ label: 'Content', to: '/studio/content' }">
    <template #actions>
      <UButton :to="pageLink" icon="fas:arrow-up-right-from-square" color="neutral" variant="ghost" aria-label="View page"><span class="max-sm:hidden">View page</span></UButton>
    </template>

    <ResourceReviewBar />

    <div class="flex flex-wrap items-center gap-3">
      <AppTabs :items="tabs" class="max-sm:w-full" />
      <ResourceStatus :res="data" />
    </div>

    <NuxtPage />
  </AppDashboardPanel>
</template>
