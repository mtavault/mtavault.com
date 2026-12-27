<script lang="ts" setup>
import type { OwnAuthorRequest } from '~/composables/useOwnAuthorRequests';

defineProps<{ requests: OwnAuthorRequest[] }>();
const emit = defineEmits<{ changed: [] }>();

const { $api } = useNuxtApp();
const toast = useToast();

const formatDay = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const withdraw = async (request: OwnAuthorRequest) => {
  try {
    await $api(`/author-claim/${request.id}`, { method: 'DELETE' });
  } catch (err: any) {
    toast.add({ title: 'Could not withdraw your request', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  // An admin may have decided in the meantime
  emit('changed');
};
</script>
<template>
  <UPageCard icon="fas:clock" title="Your Requests">
    <ul class="flex flex-col divide-y divide-default">
      <li v-for="request in requests" :key="request.id" class="flex min-h-12 items-center gap-3 py-2 text-sm">
        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <span class="truncate font-medium text-highlighted">{{ request.author.name }}</span>
          <UBadge :label="request.status === 'pending' ? 'Waiting' : 'Rejected'" :color="request.status === 'pending' ? 'warning' : 'error'" variant="soft" size="sm" class="rounded-full px-2" />
          <time :datetime="request.requestedAt" class="text-xs whitespace-nowrap text-muted">{{ formatDay(request.requestedAt) }}</time>
        </div>
        <UButton
          v-if="request.status === 'pending'"
          label="Withdraw"
          color="neutral"
          size="sm"
          :aria-label="`Withdraw the request for ${request.author.name}`"
          loading-auto
          @click="withdraw(request)"
        />
      </li>
    </ul>
  </UPageCard>
</template>
