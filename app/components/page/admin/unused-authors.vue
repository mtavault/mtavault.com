<script lang="ts" setup>
type UnusedAuthor = { id: string; name: string };

const { $api } = useNuxtApp();
const toast = useToast();

const { data: authors, error, refresh } = await useAsyncData('unused-authors', () => $api<UnusedAuthor[]>('/author/unused'));

const search = ref('');
const deletingId = ref<string>();

const matches = computed(() => {
  const term = search.value.trim().toLowerCase();

  return (authors.value ?? []).filter((author) => author.name.toLowerCase().includes(term));
});

// Without a confirmation, only the name is lost and it can be added again
const remove = async (author: UnusedAuthor) => {
  deletingId.value = author.id;

  try {
    await $api(`/author/${author.id}`, { method: 'DELETE' });
    toast.add({ title: `${author.name} was deleted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not delete ${author.name}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  deletingId.value = undefined;
};
</script>
<template>
  <UPageCard icon="fas:user-slash" title="Unused Authors" description="Not on any upload, without an account and without an open request.">
    <p v-if="error" class="text-sm text-error">Could not load the unused authors.</p>
    <p v-else-if="!authors?.length" class="text-sm text-muted">Every author is in use.</p>

    <div v-else class="flex flex-col gap-3">
      <UInput v-model="search" icon="fas:magnifying-glass" placeholder="Search author..." aria-label="Search unused authors" :ui="{ leadingIcon: 'size-4' }" />

      <p v-if="!matches.length" class="text-sm text-muted">Nothing found.</p>

      <ul v-else class="flex flex-col divide-y divide-default">
        <li v-for="author in matches" :key="author.id" class="flex items-center gap-3 py-2 text-sm">
          <span class="min-w-0 flex-1 truncate font-medium text-highlighted">{{ author.name }}</span>
          <UButton label="Delete" icon="fas:trash" color="error" size="sm" :aria-label="`Delete ${author.name}`" :disabled="!!deletingId" :loading="deletingId === author.id" @click="remove(author)" />
        </li>
      </ul>
    </div>
  </UPageCard>
</template>
