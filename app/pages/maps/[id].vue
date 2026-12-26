<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import type { NavigationMenuItem } from '@nuxt/ui';
import { useResourceSeo } from '~/composables/useResourceSeo';
import { useViewCounter } from '~/composables/useViewCounter';

const route = useRoute();
const ability = useAbility();
const { $api } = useNuxtApp();

const { data, refresh, error } = await useResource(computed(() => route.params.id as string));

if (error.value || data.value?.type !== 'map') {
  const status = error.value?.statusCode ?? 404;
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Map not found' : 'Could not load map',
    fatal: true,
  });
}

const navItems: NavigationMenuItem[] = [
  {
    label: 'Description',
    to: {
      name: 'maps-id',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:file-lines',
    exact: true,
  },
  {
    label: 'Comments',
    to: {
      name: 'maps-id-comments',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:comments',
  },
  {
    label: 'Files',
    to: {
      name: 'maps-id-files',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:folder',
  },
];

if (data.value.canEdit) navItems.push({ label: 'Edit', to: { name: 'maps-id-edit', params: { id: route.params.id } }, icon: 'fas:pen' });

useResourceSeo(data.value, 'Map');
useViewCounter(data.value);
</script>
<template>
  <AppBackdrop :resource="data" />
  <!-- Keeps the z-index of the video below the header and menus -->
  <UContainer class="isolate">
    <div class="flex flex-col lg:grid lg:grid-cols-12 gap-4 items-start">
      <div class="max-lg:w-full lg:col-span-8 xl:col-span-9 md:p-4 flex min-w-0 flex-col gap-4">
        <!-- Map ID -->
        <PageResourceHeader v-model="data" />

        <!-- Content Container -->
        <AppTabs :items="navItems" />
        <NuxtPage key="resource" keepalive />
      </div>
      <div class="max-lg:w-full lg:col-span-4 xl:col-span-3 md:p-4 lg:sticky top-(--ui-header-height)">
        <div class="flex flex-col gap-4">
          <!-- Download -->
          <PageResourceDownload :resource="data" />

          <!-- Data Card -->
          <PageResourceDataCard />

          <!-- Custom Models Card -->
          <PageResourceModelMatches :resource="data" />

          <!-- Most Used Objects Card -->
          <PageResourceMostUsedObjects />
        </div>
      </div>
    </div>
  </UContainer>
</template>
