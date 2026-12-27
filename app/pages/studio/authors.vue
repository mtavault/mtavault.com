<script lang="ts" setup>
import { useOwnAuthorRequests } from '~/composables/useOwnAuthorRequests';
import { useOwnAuthors } from '~/composables/useOwnAuthors';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Author Names', robots: 'noindex' });

const [{ data: authors, error: authorsError, refresh: refreshAuthors }, { data: requests, error: requestsError, refresh: refreshRequests }] = await Promise.all([
  useOwnAuthors(),
  useOwnAuthorRequests(),
]);

// Approved names are already listed as yours
const openRequests = computed(() => requests.value.filter((request) => request.status !== 'approved'));
const pendingIds = computed(() => new Set(requests.value.filter((request) => request.status === 'pending').map((request) => request.author.id)));

/** A request may have been approved since the page was opened */
const refresh = () => Promise.all([refreshAuthors(), refreshRequests()]);
</script>
<template>
  <AppDashboardPanel title="Author Names">
    <AppLoadError v-if="authorsError || requestsError" title="Could not load your author names" @retry="refresh()" />

    <template v-else>
      <PageStudioAuthorsNames :authors="authors" />
      <PageStudioAuthorsRequestList v-if="openRequests.length" :requests="openRequests" @changed="refresh()" />
      <PageStudioAuthorsRequestForm :pending-ids="pendingIds" @sent="refresh()" />
    </template>
  </AppDashboardPanel>
</template>
