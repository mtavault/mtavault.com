<script lang="ts" setup>
import { formatItemCount, type CollectionDetails } from '~/utils/collection';
import { getThumbnailPath } from '~/utils/thumbnail';

definePageMeta({ key: (route) => route.path });

const { $api } = useNuxtApp();
const route = useRoute();
const img = useImage();

const slug = String(route.params.slug);
const { data: collection, error } = await useAsyncData(`collection-${slug}`, () => $api<CollectionDetails>(`/collection/${encodeURIComponent(slug)}`));

if (error.value || !collection.value) {
  const status = error.value?.statusCode ?? 404;

  throw createError({ statusCode: status, statusMessage: status === 404 ? 'Collection not found' : 'Could not load this collection', fatal: true });
}

const { id, title, description, isPublished, canManage, curator, items } = collection.value;

// Its cover colors the page and shows up in shared links
const cover = items.map((item) => item.resource).find((resource) => resource.thumbnail || resource.videoID);

useSeoMeta({
  title,
  ogTitle: title,
  description: description ?? undefined,
  ogDescription: description ?? undefined,
  ogImage: cover && img(getThumbnailPath(cover), {}, { provider: 'cdn' }),
  robots: isPublished ? undefined : 'noindex',
});
</script>
<template>
  <AppBackdrop :resource="cover" />
  <UContainer>
    <div class="mx-auto flex max-w-5xl flex-col gap-8 py-8">
      <header class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center gap-2 text-sm font-medium text-toned">
          <UIcon name="fas:layer-group" class="size-4 text-primary" />
          Collection
          <UBadge v-if="!isPublished" label="Draft" color="warning" variant="soft" class="rounded-full px-2.5" />
          <UButton v-if="canManage" :to="`/admin/collections/${id}`" label="Edit" icon="fas:pen" color="neutral" size="sm" class="ml-auto" />
        </div>

        <h1 class="text-3xl! font-bold wrap-break-word text-highlighted sm:text-4xl!">{{ title }}</h1>
        <p v-if="description" class="max-w-3xl text-lg text-toned">{{ description }}</p>

        <p class="flex flex-wrap items-center gap-2 text-sm text-muted">
          <template v-if="curator">
            <AppAvatar :user-id="curator.id" size="xs" />
            <span>
              Picked by
              <NuxtLink :to="`/users/${curator.username}`" class="font-medium text-toned hover:text-highlighted hover:underline">{{ curator.displayName || curator.username }}</NuxtLink>
            </span>
            <span aria-hidden="true">•</span>
          </template>
          <span class="tabular-nums">{{ formatItemCount(items.length) }}</span>
        </p>
      </header>

      <ol v-if="items.length" class="flex flex-col gap-5">
        <li v-for="{ note, resource } in items" :key="resource.id" class="flex flex-col gap-2">
          <ResourceCardHorizontal :res="resource" />
          <p v-if="note" class="flex gap-2.5 px-4 text-sm wrap-anywhere text-toned">
            <UIcon name="fas:quote-left" class="mt-0.5 size-3.5 shrink-0 text-primary" />
            {{ note }}
          </p>
        </li>
      </ol>
      <UEmpty v-else icon="fas:layer-group" title="Nothing here yet" description="This collection has no uploads at the moment." />
    </div>
  </UContainer>
</template>
