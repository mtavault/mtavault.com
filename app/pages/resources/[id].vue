<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { useResourceSeo } from '~/composables/useResourceSeo';
import { useViewCounter } from '~/composables/useViewCounter';
import { hasVersionTab } from '~/utils/version';

const route = useRoute();

const { data, error } = await useResource(computed(() => route.params.id as string));

if (error.value || data.value?.type !== 'resource') {
  const status = error.value?.statusCode ?? 404;
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Resource not found' : 'Could not load resource',
    fatal: true,
  });
}

const params = { id: route.params.id as string };
const navItems: NavigationMenuItem[] = [{ label: 'Resource', to: { name: 'resources-id', params }, icon: 'fas:code', exact: true }];

if (hasVersionTab(data.value)) navItems.push({ label: 'Versions', to: { name: 'resources-id-versions', params }, icon: 'fas:clock-rotate-left' });
if (data.value.canEdit) navItems.push({ label: 'Edit', to: { name: 'resources-id-edit', params }, icon: 'fas:pen' });

useResourceSeo(data.value, 'Resource');
useViewCounter(data.value);
</script>
<template>
  <AppBackdrop :resource="data" />
  <!-- Keeps the z-index of the video below the header and menus -->
  <UContainer class="isolate">
    <div class="flex flex-col items-start gap-4 lg:grid lg:grid-cols-12">
      <div class="flex min-w-0 flex-col gap-4 max-lg:w-full md:p-4 lg:col-span-8 xl:col-span-9">
        <PageResourceHeader v-model="data" />

        <PageResourceReviewBar />

        <AppTabs :items="navItems" />
        <NuxtPage key="resource" keepalive />
      </div>
      <div class="top-(--ui-header-height) flex flex-col gap-4 max-lg:w-full md:p-4 lg:sticky lg:col-span-4 xl:col-span-3">
        <PageResourceDownload :resource="data" />
        <PageResourceDataCard />
        <PageResourceSimilar :resource="data" />
      </div>
    </div>
  </UContainer>
</template>
