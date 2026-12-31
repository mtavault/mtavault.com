<script lang="ts" setup>
import type { DropdownMenuItem } from '@nuxt/ui';
import { useAdminSections } from '~/composables/useAdminSections';
import { useDiscordLogin } from '~/composables/useDiscordLogin';
import { useUserSession } from '~/composables/useUserSession';

const { $api } = useNuxtApp();
const { ready, loggedIn, user } = useUserSession();
const adminSections = useAdminSections();
const login = useDiscordLogin();

const name = computed(() => user.value?.displayName || user.value?.username);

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
      label: 'Studio',
      icon: 'fas:clapperboard',
      to: '/studio',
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
    <UButton icon="fab:discord" color="neutral" size="lg" class="whitespace-nowrap" aria-label="Log in with Discord" @click="login" v-if="ready && !loggedIn"
      >Log in<span class="max-sm:hidden lg:max-2xl:hidden -ml-0.5">with Discord</span></UButton
    >
    <UDropdownMenu :items="items" :content="{ align: 'end' }" :ui="{ content: 'min-w-52' }" v-if="loggedIn">
      <UButton color="neutral" variant="ghost" trailing-icon="fas:chevron-down" :aria-label="`Account menu of ${name}`" :ui="{ trailingIcon: 'size-3 text-muted' }">
        <AppAvatar :src="user.avatarUrl" size="sm" />
      </UButton>
      <template #account>
        <UUser :name="name" :description="user.role?.name">
          <template #avatar>
            <AppAvatar :src="user.avatarUrl" />
          </template>
        </UUser>
      </template>
    </UDropdownMenu>
  </div>
</template>
