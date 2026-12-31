<script lang="ts" setup>
import type { GitHubConnection } from '~/composables/useGitHubAccount';

defineProps<{ connection: GitHubConnection }>();
const emit = defineEmits<{ changed: [] }>();

const { $api } = useNuxtApp();
const toast = useToast();

const isConnecting = ref(false);
const isConfirmOpen = ref(false);
const isDisconnecting = ref(false);

const connect = async () => {
  isConnecting.value = true;

  try {
    const { url } = await $api<{ url: string }>('/auth/github/start', { method: 'POST' });
    // Keeps loading until the browser has left the page
    await navigateTo(url, { external: true });
  } catch (err: any) {
    isConnecting.value = false;
    toast.add({ title: 'Could not open GitHub', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }
};

const disconnect = async () => {
  isDisconnecting.value = true;

  try {
    await $api('/auth/github', { method: 'DELETE' });
    toast.add({ title: 'GitHub disconnected', icon: 'fas:check', color: 'success' });
    isConfirmOpen.value = false;
  } catch (err: any) {
    toast.add({ title: 'Could not disconnect GitHub', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isDisconnecting.value = false;
  }

  emit('changed');
};
</script>
<template>
  <UPageCard icon="fab:github" title="GitHub">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm">
      <template v-if="connection.account">
        <p class="min-w-0 text-muted">
          Connected as
          <ULink :to="`https://github.com/${connection.account.username}`" target="_blank" class="font-medium text-highlighted hover:underline">{{ connection.account.username }}</ULink>
        </p>
        <UButton label="Disconnect" color="neutral" @click="isConfirmOpen = true" />
      </template>

      <template v-else-if="connection.isAvailable">
        <p class="max-w-prose text-muted">Confirm that a GitHub account belongs to you. mtavault only sees your public profile and cannot access your private repositories.</p>
        <UButton label="Connect GitHub" icon="fab:github" variant="solid" :loading="isConnecting" @click="connect" />
      </template>

      <p v-else class="text-muted">GitHub accounts cannot be connected at the moment.</p>
    </div>

    <AppConfirmModal
      v-model:open="isConfirmOpen"
      title="Disconnect GitHub?"
      description="Your GitHub ID and username will be deleted from mtavault. You can connect the account again at any time."
      confirm-label="Disconnect"
      :loading="isDisconnecting"
      @confirm="disconnect"
    />
  </UPageCard>
</template>
