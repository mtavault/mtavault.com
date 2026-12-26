<script lang="ts" setup>
type Author = { id: string; name: string; resourceCount: number };
type OwnRequest = { id: string; status: 'pending' | 'approved' | 'rejected'; author: { id: string; name: string } };

const { $api } = useNuxtApp();
const toast = useToast();

const isOpen = ref(false);
const search = ref('');
const message = ref('');
const selected = ref<Author>();
const isSending = ref(false);

const {
  data: requests,
  error: requestsError,
  refresh: refreshRequests,
} = useAsyncData('author-requests', () => $api<OwnRequest[]>('/author-claim/me'), { immediate: false, server: false, default: () => [] });

const {
  data: authors,
  status: searchStatus,
  error: searchError,
  execute: runSearch,
  clear: clearSearch,
} = useAsyncData('claimable-authors', () => $api<Author[]>('/author/claimable', { query: { search: search.value.trim() } }), { immediate: false, server: false, default: () => [] });

const isSearching = computed(() => searchStatus.value === 'pending');
const hasNoMatch = computed(() => searchStatus.value === 'success' && !authors.value.length);

// Approved names are already listed on the profile
const openRequests = computed(() => requests.value.filter((request) => request.status !== 'approved'));
const pendingIds = computed(() => new Set(requests.value.filter((request) => request.status === 'pending').map((request) => request.author.id)));

watch(isOpen, (open) => {
  if (open) refreshRequests();
});

watchDebounced(
  search,
  (value) => {
    selected.value = undefined;

    if (value.trim()) runSearch();
    else clearSearch();
  },
  { debounce: 300 },
);

const showError = (title: string, err: any) => {
  toast.add({ title, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
};

const send = async () => {
  if (!selected.value) return;

  isSending.value = true;

  try {
    await $api('/author-claim', { method: 'POST', body: { authorId: selected.value.id, message: message.value } });
    toast.add({ title: 'Request sent', description: `An admin will check that ${selected.value.name} is you.`, icon: 'fas:check', color: 'success' });

    search.value = '';
    message.value = '';
    selected.value = undefined;
  } catch (err) {
    showError('Could not send your request', err);
  } finally {
    isSending.value = false;
  }

  await refreshRequests();
};

const withdraw = async (request: OwnRequest) => {
  try {
    await $api(`/author-claim/${request.id}`, { method: 'DELETE' });
  } catch (err) {
    showError('Could not withdraw your request', err);
  }

  await refreshRequests();
};
</script>
<template>
  <UModal v-model:open="isOpen" title="Your author names" description="Request the names you have released maps under. An admin checks every request." :ui="{ overlay: 'z-500', content: 'z-501' }">
    <UButton icon="fas:plus" label="Add author name" color="neutral" size="xs" class="rounded-full px-2.5" />

    <template #body>
      <div class="flex flex-col gap-6">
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
              placeholder="How can we tell it is you? For example your YouTube channel or old forum name (optional)"
              aria-label="Note for the admins"
            />
            <UButton type="submit" variant="solid" size="lg" icon="fas:paper-plane" :label="`Request ${selected.name}`" :loading="isSending" block />
          </template>
        </form>

        <p v-if="requestsError" class="text-sm text-error">Could not load your requests.</p>

        <section v-else-if="openRequests.length" class="flex flex-col gap-2">
          <h3 class="text-sm! font-semibold">Your requests</h3>
          <ul class="flex flex-col gap-2">
            <li v-for="request in openRequests" :key="request.id" class="flex items-center gap-3 text-sm">
              <span class="truncate font-medium text-toned">{{ request.author.name }}</span>
              <UBadge :label="request.status === 'pending' ? 'Waiting' : 'Rejected'" :color="request.status === 'pending' ? 'warning' : 'error'" variant="soft" size="sm" class="rounded-full px-2" />
              <UButton
                v-if="request.status === 'pending'"
                label="Withdraw"
                color="neutral"
                variant="ghost"
                size="xs"
                class="ml-auto"
                :aria-label="`Withdraw the request for ${request.author.name}`"
                loading-auto
                @click="withdraw(request)"
              />
            </li>
          </ul>
        </section>
      </div>
    </template>
  </UModal>
</template>
