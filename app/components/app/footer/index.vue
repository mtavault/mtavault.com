<script lang="ts" setup>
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
      <UButton to="https://www.paypal.me/dnlk" target="_blank" icon="fab:paypal" label="Support Me" aria-label="PayPal" color="neutral" variant="ghost" />
      <!-- <UButton to="https://crowdin.com/project/mtavault" target="_blank" icon="fas:language" label="Help Translating" aria-label="Crowdin" color="neutral" variant="ghost" /> -->
      <UButton to="https://discord.gg/WeUrNhG" target="_blank" icon="fab:discord" aria-label="Discord" color="neutral" variant="ghost" />
      <UButton to="https://github.com/mtavault/" target="_blank" icon="fab:github" aria-label="GitHub" color="neutral" variant="ghost" />
    </template>
  </UFooter>
</template>
