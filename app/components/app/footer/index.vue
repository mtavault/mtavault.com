<script lang="ts" setup>
import { useLegalDetails } from '~/composables/useLegalDetails';
import { browseLink, communityLinks, homeLink, legalLinks, rulesLink, supportLink, typeLinks, uploadLink } from '~/utils/links';

const cookieModal = useState('cookie-modal');
const config = useRuntimeConfig();
const { isAvailable } = useLegalDetails();

/** mtavault went online in 2024 */
const years = `2024–${new Date().getFullYear()}`;
const version = [config.public.GIT_BRANCH, config.public.GIT_COMMIT, config.public.GIT_DATE].join('.');
const smallLinks = [rulesLink, ...(isAvailable ? legalLinks : [])];
const apiLink = { label: 'API', to: '/docs' };
const footerLinks = [homeLink, ...typeLinks, browseLink, uploadLink, supportLink, apiLink].map(({ label, to, ...link }) => ({ label, to, target: 'target' in link ? link.target : undefined }));
</script>
<template>
  <footer class="glass mt-12 border-t border-default">
    <UContainer class="py-6">
      <!-- Both sides are equally wide, so the middle is always centered -->
      <div class="flex flex-col items-center gap-5 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <NuxtLink to="/" aria-label="mtavault home" class="lg:justify-self-start">
          <img src="/img/logo-full.webp" alt="" class="h-8 w-auto" loading="lazy" />
        </NuxtLink>

        <nav aria-label="Footer" class="flex flex-wrap justify-center gap-x-4 gap-y-2 sm:gap-x-6 text-sm font-medium">
          <ULink v-for="link in footerLinks" :key="link.label" raw :to="link.to" :target="link.target" class="text-muted transition-colors hover:text-highlighted">
            {{ link.label }}
          </ULink>
        </nav>

        <div class="flex gap-2 lg:justify-self-end">
          <UButton v-for="{ label, ...link } in communityLinks" :key="label" v-bind="link" :aria-label="label" color="neutral" size="lg" class="rounded-full p-2.5" />
        </div>
      </div>

      <div class="mt-6 flex flex-col items-center gap-2 border-t border-default pt-4 text-xs text-muted lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <p>© {{ years }} mtavault. All rights reserved.</p>
        <p class="opacity-70">{{ version }}</p>
        <div class="flex flex-wrap justify-center gap-x-4 gap-y-2 font-medium lg:justify-end">
          <ULink v-for="link in smallLinks" :key="link.to" raw :to="link.to" class="transition-colors hover:text-highlighted">{{ link.label }}</ULink>
          <button type="button" class="font-medium transition-colors hover:text-highlighted" @click="cookieModal = true">Manage cookies</button>
        </div>
      </div>

      <p class="mx-auto mt-4 max-w-3xl text-center text-xs text-balance text-muted">
        All uploads belong to their respective authors. Not affiliated with Rockstar Games, <span class="whitespace-nowrap">Take-Two</span> Interactive or the MTA Team.
      </p>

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
