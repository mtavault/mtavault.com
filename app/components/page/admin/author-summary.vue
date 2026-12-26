<script lang="ts" setup>
import { useAuthorRequests } from '~/composables/useAuthorRequests';
import { useLinkedAuthors } from '~/composables/useLinkedAuthors';

const MAX_SHOWN = 5;

const [{ data: requests, error }, { data: linked }] = await Promise.all([useAuthorRequests(), useLinkedAuthors()]);

const shown = computed(() => requests.value?.slice(0, MAX_SHOWN) ?? []);
</script>
<template>
  <UPageCard icon="fas:user-pen" title="Authors">
    <div class="flex flex-col gap-4">
      <ul class="flex flex-wrap gap-x-8 gap-y-4">
        <li>
          <UUser :avatar="{ icon: 'fas:inbox' }" :name="String(requests?.length ?? '–')" description="Open requests" size="lg" />
        </li>
        <li>
          <UUser :avatar="{ icon: 'fas:link' }" :name="String(linked?.length ?? '–')" description="Linked authors" size="lg" />
        </li>
      </ul>

      <p v-if="error" class="text-sm text-error">Could not load the requests.</p>

      <ul v-else-if="shown.length" class="flex flex-col divide-y divide-default text-sm">
        <li v-for="request in shown" :key="request.id" class="flex items-center justify-between gap-3 py-2">
          <span class="truncate font-medium text-highlighted">{{ request.author.name }}</span>
          <span class="truncate text-muted">requested by {{ request.user.displayName || request.user.username }}</span>
        </li>
      </ul>

      <UButton
        :to="requests?.length ? '/admin/authors' : '/admin/authors/linked'"
        :label="requests?.length ? 'Review requests' : 'Manage authors'"
        trailing-icon="fas:arrow-right"
        color="neutral"
        class="self-start"
      />
    </div>
  </UPageCard>
</template>
