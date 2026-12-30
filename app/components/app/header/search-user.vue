<script lang="ts" setup>
import type { FoundUser } from '~/utils/award';

const props = defineProps<{ user: FoundUser }>();

/** Explains why a user was found whose name looks different */
const otherNames = computed(() => {
  const { username, name, authors } = props.user;
  const names = [username, ...authors].filter((entry) => entry.toLowerCase() !== name.toLowerCase());

  return [...new Set(names)].join(', ');
});
</script>
<template>
  <NuxtLink :to="{ name: 'users-username', params: { username: user.username } }" class="flex items-center gap-2.5 rounded-lg p-2">
    <AppAvatar :user-id="user.userId" size="lg" />

    <span class="min-w-0 flex-1">
      <span class="block truncate text-sm font-medium text-highlighted">{{ user.name }}</span>
      <span v-if="otherNames" class="block truncate text-xs text-muted">{{ otherNames }}</span>
    </span>

    <span class="flex shrink-0 items-center gap-1.5 text-xs text-muted"><UIcon name="fas:user" class="size-3.5" />User</span>
  </NuxtLink>
</template>
