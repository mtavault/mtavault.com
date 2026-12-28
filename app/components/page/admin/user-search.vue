<script lang="ts" setup>
import type { FoundUser } from '~/utils/award';

defineSlots<{ default: (props: { user: FoundUser }) => any }>();

const { $api } = useNuxtApp();

const find = (search: string) => $api<FoundUser[]>('/award/manage/users', { query: { search } });
</script>
<template>
  <PageAdminSearchPicker v-slot="{ result }" :find="find" :get-key="(user) => user.userId" placeholder="Search by name, Discord username or author..." label="Search users to add">
    <slot :user="result" />
  </PageAdminSearchPicker>
</template>
