<script lang="ts" setup>
import { typePaths, type VariantType } from '~/utils/resource';
import { useCurrentUrl } from '~/composables/useCurrentUrl';
import { useResource } from '~/composables/useResource';

// Has to list the values of typePaths, like the page of the upload
definePageMeta({ path: '/:variant(maps|models|resources)/:id/files' });

const route = useRoute();

const { data, error } = await useResource(route.params.id as string);

if (error.value || typePaths[data.value?.type as VariantType] !== route.params.variant) {
  // Only the page of the upload says why it was removed
  const status = error.value?.statusCode === 410 ? 404 : (error.value?.statusCode ?? 404);

  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Upload not found' : 'Could not load this upload',
    fatal: true,
  });
}

await useCurrentUrl(data.value);

const pageLink = `/${route.params.variant}/${route.params.id}`;

useSeoMeta({ title: () => `Files of ${data.value.name}`, robots: 'noindex, nofollow' });
</script>
<template>
  <AppBackdrop :resource="data" />
  <UContainer>
    <div class="flex flex-col gap-6 py-4">
      <header class="flex min-w-0 flex-col items-start gap-2">
        <UButton :to="pageLink" icon="fas:arrow-left" label="Back" :aria-label="`Back to ${data.name}`" color="neutral" variant="ghost" size="sm" class="-ml-2.5" />
        <h1 class="text-2xl! font-bold wrap-anywhere text-highlighted sm:text-3xl!">Files of {{ data.name }}</h1>
      </header>

      <ResourceFilesBrowser :resource="data" />
    </div>
  </UContainer>
</template>
