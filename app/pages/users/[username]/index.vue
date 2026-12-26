<script lang="ts" setup>
defineProps<{ isMe: boolean; userId: string; userName: string }>();
</script>
<template>
  <PageUserResourceList
    :user-id="userId"
    source="resources"
    empty-icon="fas:map"
    empty-title="No uploads yet"
    :empty-description="isMe ? 'Everything published under your author name shows up here.' : `${userName} has not shared anything yet.`"
  />
</template>
