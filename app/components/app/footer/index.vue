<script lang="ts" setup>
import { communityLinks, supportLink } from '~/utils/links';

const cookieModal = useState('cookie-modal');
const config = useRuntimeConfig();
</script>
<template>
  <UFooter>
    <template #left>
      <div class="flex gap-4 items-center">
        <img src="/img/logo.webp" class="w-16" />
        <div class="flex flex-col">
          <p class="text-sm text-muted">mtavault.com • © {{ new Date().getFullYear() }}</p>
          <span class="font-mono text-muted text-xs"> {{ config.public.GIT_BRANCH }}.{{ config.public.GIT_COMMIT }}.{{ config.public.GIT_DATE }}</span>
        </div>
      </div>
    </template>

    <template #right>
      <UButton icon="fas:cookie" label="Manage Cookies" color="neutral" variant="ghost" @click="cookieModal = true" />
      <USeparator class="h-5" orientation="vertical" />
      <UButton v-bind="supportLink" color="neutral" variant="ghost" />
      <UButton to="/" icon="fas:cloud-binary" label="API" aria-label="API" color="neutral" variant="ghost" disabled />
      <UButton v-for="{ label, ...link } in communityLinks" :key="label" v-bind="link" :aria-label="label" color="neutral" variant="ghost" />
    </template>
  </UFooter>
</template>
