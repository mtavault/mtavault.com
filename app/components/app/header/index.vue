<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { useMapMenu } from '~/composables/useMapMenu';
import { useUserSession } from '~/composables/useUserSession';
import { browseLink, communityLinks, homeLink, studioLink, supportLink, typeLinks, uploadLink } from '~/utils/links';
import { typePaths } from '~/utils/resource';

const route = useRoute();
const { loggedIn } = useUserSession();

const mapGroups = useMapMenu();

// The links only differ in the query, which is not part of the normal check
const typeItems = computed(() =>
  typeLinks.map(({ type, ...link }) => ({
    ...link,
    slot: type,
    active: (route.path === '/search' && route.query.variant === type) || route.path.startsWith(`/${typePaths[type]}/`),
  })),
);

const desktopItems = computed<NavigationMenuItem[]>(() => [homeLink, ...typeItems.value]);

const mapChildren = computed<NavigationMenuItem[]>(() => mapGroups.value.map(({ label, icon, links }) => ({ label, icon, type: 'trigger', children: links.map(({ dot, ...link }) => link) })));

const mobileItems = computed<NavigationMenuItem[][]>(() => [
  [
    homeLink,
    ...typeItems.value.map((item) => (item.slot === 'map' ? { ...item, children: mapChildren.value } : item)),
    { ...browseLink, exactQuery: true },
    ...(loggedIn.value ? [studioLink] : []),
    uploadLink,
  ],
  [...communityLinks, supportLink],
]);

const openMenu = ref('');

// The browse page has its own search field
const showSearch = computed(() => route.path !== '/search');

// Blends into the backdrop at the top of the page
const { y } = useWindowScroll();
const isAtTop = computed(() => y.value < 8);
</script>
<template>
  <UHeader class="glass transition-[background-color,border-color]" :class="{ 'border-transparent bg-transparent backdrop-blur-none': isAtTop }" :ui="{ right: 'gap-2' }">
    <template #left>
      <AppHeaderLogo />
    </template>

    <UNavigationMenu
      v-model="openMenu"
      variant="pill"
      color="neutral"
      content-orientation="vertical"
      :viewport="{ align: 'start' }"
      :items="desktopItems"
      :ui="{
        list: 'gap-1',
        link: 'px-3 py-2 before:rounded-lg',
        linkLeadingIcon: 'size-4 text-current',
        linkTrailingIcon: 'size-3',
        viewport: 'mt-1 shrink-0 rounded-lg bg-(--surface-solid) ring-accented shadow-xl shadow-black/50',
        content: 'w-xl',
      }"
    >
      <template #map-content>
        <AppHeaderMapMenu :groups="mapGroups" @select="openMenu = ''" />
      </template>
    </UNavigationMenu>

    <template #body>
      <UNavigationMenu orientation="vertical" :items="mobileItems" :ui="{ link: 'py-2.5 text-base', linkTrailingIcon: 'size-4' }" />
    </template>

    <template #right>
      <!-- Keeps its space, the menu would move otherwise -->
      <AppHeaderSearch class="hidden xl:block" :class="{ invisible: !showSearch }" />
      <UButton v-if="showSearch" to="/search" icon="fas:magnifying-glass" color="neutral" variant="ghost" size="lg" aria-label="Search" class="xl:hidden" />
      <AppHeaderStudioMenu v-if="loggedIn" class="max-sm:hidden" />
      <UButton v-else v-bind="uploadLink" color="neutral" variant="ghost" size="lg" class="max-sm:hidden" />
      <AppHeaderUserMenu />
    </template>
  </UHeader>
</template>
