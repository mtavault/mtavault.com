<script lang="ts" setup>
type UnusedAuthor = { id: string; name: string };

const { $api } = useNuxtApp();
const toast = useToast();

const { data: authors, error, refresh } = await useAsyncData('unused-authors', () => $api<UnusedAuthor[]>('/author/unused'));

const search = ref('');
const selected = ref<UnusedAuthor>();
const isConfirmOpen = ref(false);
const isDeleting = ref(false);

const matches = computed(() => {
  const term = search.value.trim().toLowerCase();

  return (authors.value ?? []).filter((author) => author.name.toLowerCase().includes(term));
});

const confirm = (author: UnusedAuthor) => {
  selected.value = author;
  isConfirmOpen.value = true;
};

const remove = async () => {
  const author = selected.value;
  if (!author) return;

  isDeleting.value = true;

  try {
    await $api(`/author/${author.id}`, { method: 'DELETE' });
    toast.add({ title: `${author.name} was deleted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not delete ${author.name}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isDeleting.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <UPageCard icon="fas:user-slash" title="Unused Authors" description="Not listed on any upload, not linked to an account and without an open request.">
    <AppLoadError v-if="error" title="Could not load the unused authors" @retry="refresh()" />
    <p v-else-if="!authors?.length" class="text-sm text-muted">Every author is in use.</p>

    <div v-else class="flex flex-col gap-3">
      <UInput v-model="search" icon="fas:magnifying-glass" placeholder="Search author..." aria-label="Search unused authors" :ui="{ leadingIcon: 'size-4' }" />

      <p v-if="!matches.length" class="text-sm text-muted">Nothing found.</p>

      <ul v-else class="flex flex-col divide-y divide-default">
        <li v-for="author in matches" :key="author.id" class="flex items-center gap-3 py-2 text-sm">
          <span class="min-w-0 flex-1 truncate font-medium text-highlighted">{{ author.name }}</span>
          <UButton label="Delete" icon="fas:trash" color="error" size="sm" :aria-label="`Delete ${author.name}`" @click="confirm(author)" />
        </li>
      </ul>
    </div>

    <AppConfirmModal v-model:open="isConfirmOpen" title="Delete this author?" confirm-label="Delete author" :loading="isDeleting" @confirm="remove">
      <p v-if="selected" class="text-sm text-toned">
        <strong>{{ selected.name }}</strong> is not used by any upload. This action cannot be undone.
      </p>
    </AppConfirmModal>
  </UPageCard>
</template>
