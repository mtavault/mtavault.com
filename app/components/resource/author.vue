<script lang="ts" setup>
const props = defineProps<{
  author: any;
  /** Only the name, for lists without space for the badge */
  plain?: boolean;
}>();

// Without an account there is no profile, the search lists everything by that name instead
const link = computed(() => {
  const { username, name } = props.author;
  if (username) return { name: 'users-username', params: { username } };

  return { path: '/search', query: { author: name, exactAuthor: 'true' } };
});

const title = computed(() => (props.author.username ? `Show the profile of ${props.author.name}` : `Show everything by ${props.author.name}`));
</script>
<template>
  <ULink v-if="plain" raw :to="link" :title="title" class="underline-offset-2 hover:text-highlighted hover:underline focus-visible:text-highlighted focus-visible:underline">{{ author.name }}</ULink>

  <ULink
    v-else
    raw
    :to="link"
    :title="title"
    class="group/author inline-flex min-w-0 max-w-56 items-center gap-1.5 rounded-full bg-elevated py-0.5 pr-2.5 pl-0.5 align-middle font-medium text-toned text-xs transition-colors hover:bg-primary hover:text-white"
  >
    <AppAvatar :user-id="author.userId" size="2xs" class="text-toned transition-colors group-hover/author:bg-white/20 group-hover/author:text-white" />
    <span class="truncate">{{ author.name }}</span>
    <slot />
  </ULink>
</template>
