<script lang="ts" setup>
import type { NuxtError } from '#app';

const props = defineProps<{ error: NuxtError }>();

const status = props.error.statusCode;
const isMissing = status === 404;
const isRemoved = status === 410;

// Our own pages say what is missing, the message for unknown addresses contains the address
const title = computed(() => {
  const message = props.error.statusMessage;
  if (message && !message.startsWith('Page not found')) return message;

  return isMissing ? 'Page not found' : 'Something went wrong';
});

const description = computed(() => {
  if (isMissing) return 'It may have been moved or deleted. Try the search or start over on the Discover page.';

  if (isRemoved) return 'This upload was removed for copyright reasons and is no longer available.';

  if (status === 403) return 'Your account does not have access to this page.';

  return 'Please try again in a moment.';
});

const icon = isMissing ? 'fas:compass' : isRemoved ? 'fas:copyright' : 'fas:triangle-exclamation';

useHead({ htmlAttrs: { lang: 'en' }, titleTemplate: '%s - mtavault', link: [{ rel: 'icon', href: '/favicon.ico' }] });
useSeoMeta({ title, robots: 'noindex' });

const leave = (redirect: string) => clearError({ redirect });
</script>
<template>
  <UApp>
    <!-- Not the layout itself, it would show the broken page again -->
    <div class="flex min-h-screen flex-col">
      <AppHeader />

      <UMain class="glass min-h-0 flex-1">
        <AppBackdrop />
        <UContainer>
          <UEmpty
            :icon="icon"
            :title="title"
            :description="description"
            :actions="[
              { label: 'Go to Discover', icon: 'fas:house', variant: 'solid', onClick: () => leave('/') },
              { label: 'Browse all', icon: 'fas:magnifying-glass', color: 'neutral', onClick: () => leave('/search') },
            ]"
          />
        </UContainer>
      </UMain>

      <AppFooter />
    </div>
  </UApp>
</template>
