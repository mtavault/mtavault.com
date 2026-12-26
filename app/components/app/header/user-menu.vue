<script lang="ts" setup>
import type { DropdownMenuItem } from '@nuxt/ui';

const { $api } = useNuxtApp();
const route = useRoute();
const config = useRuntimeConfig().public;
const { ready, loggedIn, user } = useUserSession();

const reqURL = useRequestURL();
const baseURL = 'https://discord.com/api/oauth2/authorize';
const redirectURL = new URL('login/oauth2', reqURL.protocol + '//' + reqURL.host);

const open = () => {
  const state = {
    token: crypto.randomUUID(),
    path: route.fullPath,
  };

  const oauthURL = new URL(baseURL);
  oauthURL.searchParams.set('client_id', config.discordClientID);
  oauthURL.searchParams.set('redirect_uri', redirectURL.href);
  oauthURL.searchParams.set('response_type', 'code');
  oauthURL.searchParams.set('scope', 'identify email');
  oauthURL.searchParams.set('prompt', 'consent');
  oauthURL.searchParams.set('state', btoa(JSON.stringify(state)));

  localStorage.setItem('oauth-token', state.token);
  navigateTo(oauthURL.href, {
    external: true,
  });
};

const name = computed(() => user.value?.displayName || user.value?.username);
const avatar = computed(() => ({ src: `/.avatars/${user.value?.id}.webp`, provider: 'cdn', alt: name.value }));

const items = computed<DropdownMenuItem[][]>(() => [
  [
    {
      type: 'label',
      slot: 'account',
    },
  ],
  [
    {
      label: 'Upload',
      icon: 'fas:cloud-arrow-up',
      to: '/create',
    },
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
    <UButton icon="fab:discord" color="neutral" size="lg" aria-label="Login with Discord" @click="open" v-if="ready && !loggedIn">Login<span class="max-sm:hidden xl:max-2xl:hidden -ml-0.5 whitespace-nowrap">with Discord</span></UButton>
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
