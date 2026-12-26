<script lang="ts" setup>
import type { DropdownMenuItem } from '@nuxt/ui';
import { useAdminSections } from '~/composables/useAdminSections';
import { useDiscordLogin } from '~/composables/useDiscordLogin';

const { $api } = useNuxtApp();
const { ready, loggedIn, user } = useUserSession();
const adminSections = useAdminSections();
const login = useDiscordLogin();

const name = computed(() => user.value?.displayName || user.value?.username);
const avatar = computed(() => ({ src: `/.avatars/${user.value?.id}.webp`, provider: 'cdn', alt: name.value }));

const adminItems = computed<DropdownMenuItem[]>(() => {
  if (!adminSections.value.length) return [];

  return [{ label: 'Admin', icon: 'fas:shield-halved', to: '/admin' }];
});

const items = computed<DropdownMenuItem[][]>(() => [
  [
    {
      type: 'label',
      slot: 'account',
    },
  ],
  [
    {
      label: 'Profile',
      icon: 'fas:user',
      to: { name: 'users-username', params: { username: user.value?.username } },
    },
    {
      label: 'Upload',
      icon: 'fas:cloud-arrow-up',
      to: '/create',
    },
    ...adminItems.value,
  ],
  [
    {
      label: 'Logout',
      icon: 'fas:right-from-bracket',
      color: 'error',
      onSelect: async () => {
        await $api('/auth/me', { method: 'DELETE' });
        reloadNuxtApp();
      },
    },
  ],
]);
</script>
<template>
  <div class="flex items-center">
    <UButton icon="fab:discord" color="neutral" size="lg" aria-label="Login with Discord" @click="login" v-if="ready && !loggedIn"
      >Login<span class="max-sm:hidden xl:max-2xl:hidden -ml-0.5 whitespace-nowrap">with Discord</span></UButton
    >
    <UDropdownMenu :items="items" :content="{ align: 'end' }" :ui="{ content: 'min-w-52' }" v-if="loggedIn">
      <UButton color="neutral" variant="ghost" trailing-icon="fas:chevron-down" :aria-label="`Account menu of ${name}`" :ui="{ trailingIcon: 'size-3 text-muted' }">
        <UAvatar v-bind="avatar" size="sm" />
      </UButton>
      <template #account>
        <UUser :name="name" :avatar="avatar" :description="user.role?.name" />
      </template>
    </UDropdownMenu>
  </div>
</template>
