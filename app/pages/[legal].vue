<script lang="ts" setup>
import { useLegalDetails } from '~/composables/useLegalDetails';

definePageMeta({ path: '/:legal(privacy|legal-notice)', key: (route) => route.path });

// The texts are long, so other pages don't load them
const pages = {
  privacy: { title: 'Privacy Policy', load: () => import('~/assets/legal/privacy.html?raw') },
  'legal-notice': { title: 'Legal Notice', load: () => import('~/assets/legal/legal-notice.html?raw') },
};

const route = useRoute();
const { title, load } = pages[route.params.legal as keyof typeof pages];

const { isAvailable, fill } = useLegalDetails();
if (!isAvailable) throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true });

const text = fill((await load()).default);

useSeoMeta({ title });
</script>
<template>
  <AppBackdrop />
  <UContainer class="max-w-3xl">
    <div class="flex flex-col gap-6 py-8">
      <h1 class="text-3xl! font-bold text-highlighted sm:text-4xl!">{{ title }}</h1>
      <div class="rich-text" v-html="text" />
    </div>
  </UContainer>
</template>
