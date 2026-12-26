<script lang="ts" setup>
const props = defineProps<{
  author: any;
}>();

// Without an account there is no profile, the search lists everything by that name instead
const link = computed(() => {
  const { username, name } = props.author;
  if (username) return { name: 'users-username', params: { username } };

  return { path: '/search', query: { author: name, exactAuthor: 'true' } };
});

// Most authors have no account and therefore no avatar
const initial = computed(() => props.author.name.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase());
</script>
<template>
  <ULink
    raw
    :to="link"
    :title="author.username ? `Show the profile of ${author.name}` : `Show everything by ${author.name}`"
    class="group/author inline-flex min-w-0 max-w-56 items-center gap-1.5 rounded-full bg-elevated py-0.5 pr-2.5 pl-0.5 align-middle font-medium text-toned text-xs transition-colors hover:bg-primary hover:text-white"
  >
    <UAvatar
      :src="author.userId ? `/.avatars/${author.userId}.webp` : undefined"
      provider="cdn"
      :text="initial"
      size="2xs"
      :ui="{ root: 'transition-colors group-hover/author:bg-white/20', fallback: 'text-[0.65rem] font-semibold text-toned group-hover/author:text-white' }"
    />
    <span class="truncate">{{ author.name }}</span>
  </ULink>
</template>
