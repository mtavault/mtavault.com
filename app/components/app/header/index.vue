<script lang="ts" setup>
import { communityLinks, supportLink } from '~/utils/links';

const route = useRoute();

const navItems = [
  {
    label: 'Discover',
    to: '/',
    icon: 'fas:house',
    exact: true,
  },
  {
    label: 'Browse All',
    to: '/search',
    icon: 'fas:magnifying-glass',
  },
];
const uploadItem = { label: 'Upload', to: '/create', icon: 'fas:cloud-arrow-up' };
const menuItems = [[...navItems, uploadItem], [...communityLinks, supportLink]];

// Browse All has its own search field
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

    <UNavigationMenu variant="pill" color="neutral" :items="navItems" :ui="{ list: 'gap-1', link: 'px-3.5 py-2 before:rounded-lg', linkLeadingIcon: 'size-4 text-current' }" />

    <template #body>
      <UNavigationMenu orientation="vertical" :items="menuItems" :ui="{ link: 'py-2.5 text-base' }" />
    </template>

    <template #right>
      <template v-if="showSearch">
        <AppHeaderSearch class="hidden xl:block" />
        <UButton to="/search" icon="fas:magnifying-glass" color="neutral" variant="ghost" size="lg" aria-label="Search" class="xl:hidden" />
      </template>
      <UButton v-bind="uploadItem" color="neutral" variant="ghost" size="lg" class="max-sm:hidden" />
      <AppHeaderUserMenu />
    </template>
  </UHeader>
</template>
