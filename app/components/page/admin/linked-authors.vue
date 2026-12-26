<script lang="ts" setup>
import { useLinkedAuthors, type LinkedAuthor } from '~/composables/useLinkedAuthors';

const { $api } = useNuxtApp();
const toast = useToast();

const { data: authors, error, refresh } = await useLinkedAuthors();

const search = ref('');
const selected = ref<LinkedAuthor>();
const isConfirmOpen = ref(false);
const isSaving = ref(false);

const userName = (author: LinkedAuthor) => author.user?.displayName || author.user?.username || 'Deleted account';

const matches = computed(() => {
  const term = search.value.trim().toLowerCase();

  return (authors.value ?? []).filter((author) => [author.name, author.user?.username, author.user?.displayName].some((value) => value?.toLowerCase().includes(term)));
});

const confirm = (author: LinkedAuthor) => {
  selected.value = author;
  isConfirmOpen.value = true;
};

const unlink = async () => {
  const author = selected.value;
  if (!author) return;

  isSaving.value = true;

  try {
    await $api(`/author/${author.id}/user/${author.userId}`, { method: 'DELETE' });
    toast.add({ title: `${author.name} is no longer linked`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not remove the link', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isSaving.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <UPageCard icon="fas:link" title="Linked Authors">
    <p v-if="error" class="text-sm text-error">Could not load the linked authors.</p>
    <p v-else-if="!authors?.length" class="text-sm text-muted">No author is linked to an account yet.</p>

    <div v-else class="flex flex-col gap-3">
      <UInput v-model="search" icon="fas:magnifying-glass" placeholder="Search author or user..." aria-label="Search linked authors" :ui="{ leadingIcon: 'size-4' }" />

      <p v-if="!matches.length" class="text-sm text-muted">Nothing found.</p>

      <ul v-else class="flex flex-col divide-y divide-default">
        <li v-for="author in matches" :key="author.id" class="flex items-center gap-3 py-2 text-sm">
          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <span class="truncate font-medium text-highlighted">{{ author.name }}</span>
            <UIcon name="fas:arrow-right" class="size-3 shrink-0 text-muted" />
            <ResourceAuthor v-if="author.user" :author="{ name: userName(author), username: author.user.username, userId: author.userId }" />
            <span v-else class="text-muted italic">{{ userName(author) }}</span>
            <span class="text-xs whitespace-nowrap text-muted">{{ author.resourceCount }} {{ author.resourceCount === 1 ? 'upload' : 'uploads' }}</span>
          </div>
          <UButton label="Undo" icon="fas:link-slash" color="error" size="sm" :aria-label="`Remove the link between ${author.name} and ${userName(author)}`" @click="confirm(author)" />
        </li>
      </ul>
    </div>

    <UModal v-model:open="isConfirmOpen" title="Undo this link?" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
      <template #body>
        <p v-if="selected" class="text-sm text-toned">
          Everything by <strong>{{ selected.name }}</strong> disappears from the profile of <strong>{{ userName(selected) }}</strong
          >. The uploads stay online, and the name can be requested again.
        </p>
      </template>
      <template #footer>
        <UButton label="Cancel" color="neutral" @click="isConfirmOpen = false" />
        <UButton label="Undo link" icon="fas:link-slash" color="error" variant="solid" :loading="isSaving" @click="unlink" />
      </template>
    </UModal>
  </UPageCard>
</template>
