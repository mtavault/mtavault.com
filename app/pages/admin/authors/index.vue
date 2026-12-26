<script lang="ts" setup>
import { useAuthorRequests, type AuthorRequest } from '~/composables/useAuthorRequests';

const { $api } = useNuxtApp();
const toast = useToast();

const { data: requests, error, refresh } = await useAuthorRequests();

const reviewingId = ref<string>();

const review = async (request: AuthorRequest, status: 'approved' | 'rejected') => {
  reviewingId.value = request.id;

  try {
    await $api(`/author-claim/${request.id}`, { method: 'PATCH', body: { status } });
    toast.add({ title: `${request.author.name} ${status}`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not save your decision', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  reviewingId.value = undefined;
};
</script>
<template>
  <div class="flex flex-col gap-6">
    <p class="text-sm text-muted">Approving a request puts everything by that author on the profile of the user.</p>

    <UEmpty
      v-if="error"
      icon="fas:triangle-exclamation"
      title="Could not load requests"
      description="Something went wrong while loading. Please try again."
      :actions="[{ label: 'Try again', onClick: () => refresh() }]"
    />
    <UEmpty v-else-if="!requests?.length" icon="fas:check" title="All done" description="There are no open requests." />

    <ul v-else class="flex flex-col gap-4">
      <li v-for="request in requests" :key="request.id">
        <UPageCard icon="fas:user-pen" :title="request.author.name">
          <div class="flex flex-col gap-4">
            <div class="flex flex-wrap items-center gap-2 text-sm text-muted">
              Requested by
              <ResourceAuthor :author="{ name: request.user.displayName || request.user.username, username: request.user.username, userId: request.user.id }" />
              <span>({{ request.user.username }})</span>
              <time :datetime="request.requestedAt">{{ new Date(request.requestedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) }}</time>
            </div>

            <p v-if="request.message" class="text-sm wrap-anywhere whitespace-pre-line text-toned">{{ request.message }}</p>
            <p v-else class="text-sm text-muted italic">No note</p>

            <div class="flex flex-col gap-1 text-sm">
              <p class="text-muted">{{ request.author.resourceCount }} {{ request.author.resourceCount === 1 ? 'upload' : 'uploads' }} by this author</p>
              <p v-if="request.author.samples.length" class="flex flex-wrap gap-x-4 gap-y-1">
                <ResourceLink v-for="sample in request.author.samples" :id="sample.sfu" :key="sample.sfu" :type="sample.type" class="text-primary hover:underline">{{ sample.name }}</ResourceLink>
              </p>
            </div>

            <div class="flex justify-end gap-2">
              <UButton label="Reject" icon="fas:xmark" color="error" :disabled="!!reviewingId" @click="review(request, 'rejected')" />
              <UButton label="Approve" icon="fas:check" variant="solid" :disabled="!!reviewingId" @click="review(request, 'approved')" />
            </div>
          </div>
        </UPageCard>
      </li>
    </ul>
  </div>
</template>
