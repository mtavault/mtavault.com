<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { authorNameLink, contentLink, menuLinkClass, studioLink, uploadLink } from '~/utils/links';

const links = [contentLink, authorNameLink, uploadLink];
const items: NavigationMenuItem[] = [{ ...studioLink, slot: 'studio', children: links }];

const openMenu = ref('');
</script>
<template>
  <UNavigationMenu
    v-model="openMenu"
    variant="pill"
    color="neutral"
    content-orientation="vertical"
    :viewport="{ align: 'end' }"
    :items="items"
    :ui="{
      link: 'px-3 py-2 before:rounded-lg',
      linkLeadingIcon: 'size-4 text-current',
      linkTrailingIcon: 'size-3',
      viewport: 'mt-3 shrink-0 rounded-lg bg-(--surface-solid) ring-accented shadow-xl shadow-black/50',
      content: 'w-72',
    }"
  >
    <template #studio-content>
      <div class="p-2">
        <AppHeaderStudioPreview />

        <ul class="flex flex-col gap-0.5">
          <li v-for="{ label, icon, to } in links" :key="to">
            <ULink :to="to" raw :class="menuLinkClass" class="text-toned" @click="openMenu = ''">
              <UIcon :name="icon" class="size-4 shrink-0 text-muted" />
              {{ label }}
            </ULink>
          </li>
        </ul>
      </div>
    </template>
  </UNavigationMenu>
</template>
