<script lang="ts" setup>
import { formatItemCount, type AdminCollection } from '~/utils/collection';
import { formatDate } from '~/utils/format';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Collections', robots: 'noindex' });

const { $api } = useNuxtApp();
const toast = useToast();

const { data: collections, error, refresh } = await useAsyncData('admin-collections', () => $api<AdminCollection[]>('/collection/manage'));

const selected = ref<AdminCollection>();
const isConfirmOpen = ref(false);
const isDeleting = ref(false);

const confirm = (collection: AdminCollection) => {
  selected.value = collection;
  isConfirmOpen.value = true;
};

const remove = async () => {
  const collection = selected.value;
  if (!collection) return;

  isDeleting.value = true;

  try {
    await $api(`/collection/${collection.id}`, { method: 'DELETE' });
    toast.add({ title: `${collection.title} was deleted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not delete ${collection.title}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isDeleting.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Collections">
    <AppLoadError v-if="error" title="Could not load the collections" @retry="refresh()" />

    <UPageCard v-else icon="fas:layer-group" title="All Collections">
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-muted">Hand-picked uploads with their own page. The 6 newest are shown on the Discover page.</p>
          <UButton to="/admin/collections/new" label="New collection" icon="fas:plus" variant="solid" />
        </div>

        <p v-if="!collections?.length" class="text-sm text-muted">There are no collections yet.</p>

        <ul v-else class="flex flex-col divide-y divide-default">
          <li v-for="collection in collections" :key="collection.id" class="flex items-center justify-between gap-4 py-3 text-sm">
            <div class="flex min-w-0 flex-col gap-1">
              <div class="flex min-w-0 items-center gap-2">
                <NuxtLink :to="`/admin/collections/${collection.id}`" class="truncate font-medium text-highlighted hover:underline">{{ collection.title }}</NuxtLink>
                <UBadge :label="collection.isPublished ? 'Online' : 'Draft'" :color="collection.isPublished ? 'success' : 'warning'" variant="soft" size="sm" class="shrink-0 rounded-full px-2" />
              </div>
              <p class="text-xs text-muted tabular-nums">{{ formatItemCount(collection.count) }} • changed {{ formatDate(collection.updatedAt) }}</p>
            </div>

            <div class="flex shrink-0 gap-2">
              <UButton
                :to="`/collections/${collection.slug}`"
                icon="fas:arrow-up-right-from-square"
                color="neutral"
                size="sm"
                :title="collection.isPublished ? 'View page' : 'Preview'"
                :aria-label="`View ${collection.title}`"
              />
              <UButton :to="`/admin/collections/${collection.id}`" icon="fas:pen" color="neutral" size="sm" title="Edit" :aria-label="`Edit ${collection.title}`" />
              <UButton icon="fas:trash" color="error" size="sm" title="Delete" :aria-label="`Delete ${collection.title}`" @click="confirm(collection)" />
            </div>
          </li>
        </ul>
      </div>
    </UPageCard>

    <AppConfirmModal v-model:open="isConfirmOpen" title="Delete this collection?" confirm-label="Delete collection" :loading="isDeleting" @confirm="remove">
      <p v-if="selected" class="text-sm text-toned">
        <strong>{{ selected.title }}</strong> and its page are deleted. The uploads in it stay online. This action cannot be undone.
      </p>
    </AppConfirmModal>
  </AppDashboardPanel>
</template>
