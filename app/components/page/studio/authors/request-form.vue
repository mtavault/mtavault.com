<script lang="ts" setup>
defineProps<{ pendingIds: Set<string> }>();
const emit = defineEmits<{ sent: [] }>();

type Author = { id: string; name: string; resourceCount: number };

const { $api } = useNuxtApp();
const toast = useToast();

const search = ref('');
const message = ref('');
const selected = ref<Author>();
const isSending = ref(false);

const {
  data: authors,
  status: searchStatus,
  error: searchError,
  execute: runSearch,
  clear: clearSearch,
} = useAsyncData('claimable-authors', () => $api<Author[]>('/author/claimable', { query: { search: search.value.trim() } }), { immediate: false, server: false, default: () => [] });

const isSearching = computed(() => searchStatus.value === 'pending');
const hasNoMatch = computed(() => searchStatus.value === 'success' && !authors.value.length);

watchDebounced(
  search,
  (value) => {
    selected.value = undefined;

    if (value.trim()) runSearch();
    else clearSearch();
  },
  { debounce: 300 },
);

const send = async () => {
  const author = selected.value;
  if (!author) return;

  isSending.value = true;

  try {
    await $api('/author-claim', { method: 'POST', body: { authorId: author.id, message: message.value } });
    toast.add({ title: 'Request sent', description: `An administrator will verify that ${author.name} belongs to you.`, icon: 'fas:check', color: 'success' });

    search.value = '';
    message.value = '';
    selected.value = undefined;
  } catch (err: any) {
    toast.add({ title: 'Could not send your request', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSending.value = false;
  }

  emit('sent');
};
</script>
<template>
  <UPageCard icon="fas:plus" title="Request a Name">
    <form class="flex flex-col gap-3" @submit.prevent="send">
      <UInput v-model="search" icon="fas:magnifying-glass" size="lg" placeholder="Search your author name..." aria-label="Author name" :loading="isSearching" />

      <p v-if="searchError" class="text-sm text-error">The search failed. Please try again.</p>
      <p v-else-if="hasNoMatch" class="text-sm text-muted">No free author with this name. It may already belong to an account.</p>

      <ul v-else-if="authors.length" class="flex flex-col gap-1">
        <li v-for="author in authors" :key="author.id">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            :class="selected?.id === author.id ? 'bg-primary/20 text-highlighted' : 'text-toned enabled:hover:bg-elevated'"
            :aria-pressed="selected?.id === author.id"
            :disabled="pendingIds.has(author.id)"
            @click="selected = author"
          >
            <span class="truncate">{{ author.name }}</span>
            <span class="text-xs font-normal whitespace-nowrap text-muted">
              <template v-if="pendingIds.has(author.id)">Requested</template>
              <template v-else>{{ author.resourceCount }} {{ author.resourceCount === 1 ? 'upload' : 'uploads' }}</template>
            </span>
          </button>
        </li>
      </ul>

      <template v-if="selected">
        <UTextarea
          v-model="message"
          :rows="3"
          :maxlength="500"
          placeholder="How can your identity be verified? For example, with your YouTube channel or former forum name (optional)"
          aria-label="Note for the administrators"
        />
        <UButton type="submit" variant="solid" size="lg" icon="fas:paper-plane" :label="`Request ${selected.name}`" :loading="isSending" block />
      </template>
    </form>
  </UPageCard>
</template>
