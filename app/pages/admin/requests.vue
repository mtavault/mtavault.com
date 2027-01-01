<script lang="ts" setup>
import { useLiveRequests, type LiveRequest } from '~/composables/useLiveRequests';
import { formatCount } from '~/utils/format';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Live requests', robots: 'noindex' });

const MAX_SHOWN = 200;
const ALL = 'all';
const ERRORS = 'errors';

const filterItems = [
  { label: 'All requests', value: ALL },
  { label: 'Only errors', value: ERRORS },
];

const { $api } = useNuxtApp();
const toast = useToast();
const { requests, isPaused, isLoaded, hasError } = useLiveRequests();

const search = ref('');
const filter = ref(ALL);
const isHidingBots = ref(false);

const isError = ({ status }: LiveRequest) => status >= 400;
const getText = ({ method, path, status, address, program, user }: LiveRequest) => [method, path, status, address, program, user?.name, user?.username].join(' ').toLowerCase();

const matching = computed(() => {
  const words = search.value.trim().toLowerCase();

  return requests.value.filter((request) => {
    if (isHidingBots.value && request.isBot) return false;

    if (filter.value === ERRORS && !isError(request)) return false;

    return getText(request).includes(words);
  });
});
const shown = computed(() => matching.value.slice(0, MAX_SHOWN));

const formatTime = (date: string) => new Date(date).toLocaleTimeString('en-GB');

const selected = ref<LiveRequest>();
const isConfirming = ref(false);
const isSaving = ref(false);

const askToBlock = (request: LiveRequest) => {
  selected.value = request;
  isConfirming.value = true;
};

const block = async (isProgramBlocked: boolean) => {
  if (!selected.value) return;

  isSaving.value = true;

  try {
    await $api(`/admin/abuse/requests/${selected.value.id}/block`, { method: 'POST', body: { isProgramBlocked } });
    await refreshNuxtData('unusual-visitors');
    toast.add({ title: 'Visitor blocked', description: 'The block can be lifted on the Abuse page.', icon: 'fas:check', color: 'success' });
    isConfirming.value = false;
  } catch (err: any) {
    toast.add({ title: 'Could not block the visitor', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  isSaving.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Live requests">
    <p class="text-sm text-muted">
      The latest requests that visitors sent directly to the API. Pages loaded by the website server and files from the CDN are not included. Up to 1,000 requests are kept in memory and nothing is
      saved.
    </p>

    <!-- Long names and paths would make the card wider than the screen -->
    <UPageCard :ui="{ container: 'min-w-0' }">
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <UInput
            v-model="search"
            icon="fas:magnifying-glass"
            placeholder="Filter by address, program, path or user..."
            aria-label="Filter requests"
            class="min-w-48 flex-1 max-sm:basis-full"
            :ui="{ leadingIcon: 'size-4' }"
          />
          <USelect v-model="filter" :items="filterItems" aria-label="Status" class="w-36" />
          <USwitch v-model="isHidingBots" label="Hide bots" class="max-sm:order-last" />
          <UButton :label="isPaused ? 'Resume' : 'Pause'" :icon="isPaused ? 'fas:play' : 'fas:pause'" color="neutral" class="w-26" @click="isPaused = !isPaused" />
        </div>

        <p class="flex items-center gap-2 text-sm text-muted tabular-nums">
          <span class="size-2 rounded-full" :class="hasError ? 'bg-error' : isPaused ? 'bg-accented' : 'animate-pulse bg-success'" aria-hidden="true" />
          <template v-if="hasError">Connection lost, trying again...</template>
          <template v-else-if="isPaused">Paused</template>
          <template v-else>Live</template>
          <span aria-hidden="true">•</span>
          {{ matching.length > MAX_SHOWN ? `Latest ${MAX_SHOWN} of ${matching.length.toLocaleString('en-US')}` : formatCount(matching.length, 'request') }}
        </p>

        <UEmpty
          v-if="isLoaded && !shown.length"
          icon="fas:wave-pulse"
          title="No requests"
          :description="requests.length ? 'No request matches the filter.' : 'New requests will appear here automatically.'"
        />

        <ul v-else class="flex flex-col divide-y divide-default">
          <li v-for="request in shown" :key="request.id" class="flex items-center gap-3 py-2 text-sm">
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <p class="flex min-w-0 items-baseline gap-2">
                <UBadge :label="String(request.status)" :color="isError(request) ? 'error' : 'success'" variant="soft" size="sm" class="shrink-0 tabular-nums" />
                <span class="shrink-0 text-xs font-semibold text-muted">{{ request.method }}</span>
                <span class="line-clamp-2 min-w-0 font-medium wrap-anywhere text-highlighted" :title="request.path">{{ request.path }}</span>
              </p>
              <p class="flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-muted tabular-nums">
                <time :datetime="request.at">{{ formatTime(request.at) }}</time>
                <span aria-hidden="true">•</span>
                <span>{{ request.duration }} ms</span>
                <span aria-hidden="true">•</span>
                <button type="button" class="cursor-pointer text-left wrap-anywhere hover:underline" title="Show only this address" @click="search = request.address">{{ request.address }}</button>
                <template v-if="request.user">
                  <span aria-hidden="true">•</span>
                  <NuxtLink :to="{ name: 'users-username', params: { username: request.user.username } }" class="text-toned hover:underline">{{ request.user.name }}</NuxtLink>
                </template>
              </p>
              <p class="truncate text-xs text-muted" :title="request.program">{{ request.program || 'Unknown program' }}</p>
            </div>

            <UButton icon="fas:ban" color="error" variant="ghost" size="sm" title="Block this visitor" aria-label="Block this visitor" @click="askToBlock(request)" />
          </li>
        </ul>
      </div>
    </UPageCard>

    <PageAdminBlockModal v-if="selected" v-model:open="isConfirming" :visitor="selected" :loading="isSaving" @confirm="block" />
  </AppDashboardPanel>
</template>
