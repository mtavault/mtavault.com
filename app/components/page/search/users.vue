<script lang="ts" setup>
import { MIN_SEARCH_LENGTH, useUserSearch } from '~/composables/useUserSearch';

const props = defineProps<{ search: string }>();

const searchUsers = useUserSearch();

const { data: users } = useAsyncData('search-users', async () => (props.search.length < MIN_SEARCH_LENGTH ? [] : searchUsers(props.search)), { watch: [() => props.search] });
</script>
<template>
  <section v-if="users?.length" class="flex flex-wrap items-center gap-2 pt-4" aria-label="Users">
    <h2 class="text-sm! font-medium text-muted">Users</h2>
    <ul class="contents">
      <li v-for="user in users" :key="user.userId" class="flex min-w-0"><ResourceAuthor :author="user" large /></li>
    </ul>
  </section>
</template>
