<script lang="ts" setup>
import { browseLink, communityLinks, homeLink, supportLink, typeLinks, uploadLink } from '~/utils/links';

const cookieModal = useState('cookie-modal');
const config = useRuntimeConfig();

const version = [config.public.GIT_BRANCH, config.public.GIT_COMMIT, config.public.GIT_DATE].join('.');
const footerLinks = [homeLink, ...typeLinks, browseLink, uploadLink, supportLink].map(({ label, to, ...link }) => ({ label, to, target: 'target' in link ? link.target : undefined }));
</script>
<template>
  <footer class="glass mt-12 border-t border-default">
    <UContainer class="py-6">
      <div class="flex flex-col items-center gap-5 md:flex-row md:justify-between">
        <NuxtLink to="/" aria-label="mtavault home">
          <img src="/img/logo-full.webp" alt="" class="h-8 w-auto" loading="lazy" />
        </NuxtLink>

        <nav aria-label="Footer" class="flex flex-wrap justify-center gap-x-4 gap-y-2 sm:gap-x-6 text-sm font-medium">
          <ULink v-for="link in footerLinks" :key="link.label" raw :to="link.to" :target="link.target" class="text-muted transition-colors hover:text-highlighted">
            {{ link.label }}
          </ULink>
          <!-- Not available yet -->
          <span class="cursor-not-allowed text-muted opacity-50">API</span>
        </nav>

        <div class="flex gap-2">
          <UButton v-for="{ label, ...link } in communityLinks" :key="label" v-bind="link" :aria-label="label" color="neutral" size="lg" class="rounded-full p-2.5" />
        </div>
      </div>

      <div class="mt-6 flex flex-col items-center justify-between gap-2 border-t border-default pt-4 text-xs text-muted sm:flex-row">
        <p>© {{ new Date().getFullYear() }} mtavault.com</p>
        <p class="opacity-70">{{ version }}</p>
        <button type="button" class="font-medium transition-colors hover:text-highlighted" @click="cookieModal = true">Manage cookies</button>
      </div>

      <div class="mt-4 flex justify-center">
        <!-- The † is only in the extended version of our font, which is 164 KB -->
        <p class="text-center text-xs text-balance text-muted">
          🕊️ In loving memory of <ULink to="/users/datxer0" raw class="font-medium text-toned transition-colors hover:text-highlighted">Xer0 (<span class="font-[system-ui]">†</span> 2026)</ULink>,
          R4ge (<span class="font-[system-ui]">†</span> 2025), Tarkaan (<span class="font-[system-ui]">†</span> 2016) and all other community members who left us too soon ♥️
        </p>
      </div>
    </UContainer>
  </footer>
</template>
