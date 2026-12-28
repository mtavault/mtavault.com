<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui';
import { useUserProfile } from '~/composables/useUserProfile';
import { useUserSession } from '~/composables/useUserSession';

// Another user needs a fresh setup, switching tabs or pages of the list does not
definePageMeta({ key: (route) => `user-${route.params.username}` });

const route = useRoute();
const img = useImage();
const { user: me } = useUserSession();

const { data, error, refresh } = await useUserProfile(route.params.username as string);

if (error.value || !data.value) {
  const status = error.value?.statusCode ?? 404;

  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'User not found' : 'Could not load user',
    fatal: true,
  });
}

// Links with the id keep working, but every profile has only one address
const username = data.value.username;

if (route.params.username !== username) {
  const profile = { name: route.name as string, params: { username }, query: route.query };
  await navigateTo(profile, { redirectCode: 301, replace: true });
}

const name = computed(() => data.value.displayName || data.value.username);
const isMe = computed(() => me.value?.id === data.value.id);

const compact = (value: number) => Intl.NumberFormat('en-us', { notation: 'compact' }).format(value);

const stats = computed(() => [
  { icon: 'fas:map', label: 'Uploads', value: data.value.stats.resources },
  { icon: 'fas:eye', label: 'Views', value: data.value.stats.views },
  { icon: 'fas:download', label: 'Downloads', value: data.value.stats.downloads },
  { icon: 'fas:heart', label: 'Likes received', value: data.value.stats.likesReceived },
]);

// Worth showing only when it differs from the name of the account
const aliases = computed(() => data.value.authors.filter((author: any) => author.name !== name.value));

const hasAwards = computed(() => data.value.awards.length > 0 || data.value.userAwards.length > 0 || data.value.automaticAwards.length > 0);
const hasSidebar = computed(() => data.value.collaborators.length > 0 || data.value.tags.length > 0);

const navItems = computed<NavigationMenuItem[]>(() => [
  { label: 'Uploads', to: { name: 'users-username', params: { username } }, icon: 'fas:map', badge: compact(data.value.stats.resources), exact: true },
  { label: 'Likes', to: { name: 'users-username-likes', params: { username } }, icon: 'fas:heart', badge: compact(data.value.stats.likesGiven) },
]);

const description = computed(() => {
  const count = data.value.stats.resources;
  return `${name.value} has shared ${count} ${count === 1 ? 'creation' : 'creations'} on mtavault.`;
});

// Not a computed, the CDN provider needs the Nuxt context which is gone when the head renders
const avatar = img(`/.avatars/${data.value.id}.webp`, {}, { provider: 'cdn' });

useSeoMeta({
  title: () => name.value,
  ogTitle: () => name.value,
  twitterTitle: () => name.value,
  description,
  ogDescription: description,
  ogImage: avatar,
  ogType: 'profile',
  twitterCard: 'summary',
});
</script>
<template>
  <AppBackdrop :resource="data.topResource ?? undefined" />
  <UContainer class="isolate">
    <div class="flex flex-col gap-6 md:py-4">
      <!-- Name & stats -->
      <header class="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 sm:gap-x-6">
          <AppAvatar :user-id="data.id" :width="112" class="size-20 text-4xl shadow-lg ring-2 shadow-black/40 ring-accented sm:size-28 sm:text-5xl" :class="{ 'sm:row-span-2': hasAwards }" />
          <div class="flex min-w-0 flex-col gap-2" :class="{ 'sm:self-end': hasAwards }">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 class="text-3xl! leading-tight font-bold wrap-anywhere text-highlighted sm:text-4xl!">{{ name }}</h1>
              <UTooltip v-if="data.role" :text="data.role.description ?? undefined">
                <AppRoleBadge :role="data.role" :tabindex="data.role.description ? 0 : undefined" />
              </UTooltip>
            </div>
            <p class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span class="inline-flex items-center gap-1.5" title="Discord username"><UIcon name="fab:discord" class="size-4 shrink-0" />{{ data.username }}</span>
              <span v-if="data.createdAt">
                Joined <time :datetime="data.createdAt">{{ new Date(data.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) }}</time>
              </span>
            </p>
            <div v-if="aliases.length || isMe" class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <p v-if="aliases.length">
                Creates as <span class="font-medium text-toned">{{ aliases.map((author: any) => author.name).join(', ') }}</span>
              </p>
              <UButton v-if="isMe" to="/studio/authors" icon="fas:user-pen" label="Author names" color="neutral" size="xs" class="rounded-full px-2.5" />
            </div>
          </div>

          <!-- Below the picture on phones, there is too little space next to it -->
          <PageUserAwards
            v-if="hasAwards"
            class="mt-4 max-sm:col-span-2 sm:mt-2 sm:self-start"
            :awards="data.awards"
            :user-awards="data.userAwards"
            :automatic-awards="data.automaticAwards"
            :user-id="data.id"
            :user-name="name"
            @changed="refresh()"
          />
        </div>

        <ul class="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:gap-x-8 lg:shrink-0">
          <li v-for="stat in stats" :key="stat.label" :title="stat.value.toLocaleString('en-US')">
            <UUser :avatar="{ icon: stat.icon }" :name="compact(stat.value)" :description="stat.label" size="lg" :ui="{ name: 'tabular-nums' }" />
          </li>
        </ul>
      </header>

      <div class="flex flex-col gap-6" :class="{ 'lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start': hasSidebar }">
        <div class="flex min-w-0 flex-col gap-4">
          <AppTabs :items="navItems" />
          <NuxtPage :is-me="isMe" :user-id="data.id" :user-name="name" />
        </div>

        <aside v-if="hasSidebar" class="flex flex-col gap-4">
          <UPageCard v-if="data.collaborators.length" :ui="{ container: 'gap-y-3' }">
            <AppCardHeader icon="fas:users" title="Collaborators" />
            <ul class="flex flex-wrap gap-1.5">
              <li v-for="author in data.collaborators" :key="author.id" class="flex min-w-0">
                <ResourceAuthor :author="author">
                  <!-- Most only have one, which is clear without a number -->
                  <span v-if="author.count > 1" :title="`${author.count} uploads together`" class="shrink-0 text-muted tabular-nums group-hover/author:text-white">×{{ author.count }}</span>
                </ResourceAuthor>
              </li>
            </ul>
          </UPageCard>
          <UPageCard v-if="data.tags.length" :ui="{ container: 'gap-y-3' }">
            <AppCardHeader icon="fas:tags" title="Favorite Tags" />
            <div class="flex flex-wrap gap-1.5">
              <ResourceTag v-for="tag in data.tags" :key="tag.value" :tag="tag.value" :is-special="tag.isSpecial" />
            </div>
          </UPageCard>
        </aside>
      </div>
    </div>
  </UContainer>
</template>
