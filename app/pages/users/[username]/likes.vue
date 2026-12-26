<script lang="ts" setup>
defineProps<{ isMe: boolean; userId: string; userName: string }>();
</script>
<template>
  <PageUserResourceList
    :user-id="userId"
    source="likes"
    empty-icon="fas:heart"
    empty-title="No likes yet"
    :empty-description="isMe ? 'Everything you like shows up here.' : `${userName} has not liked anything yet.`"
  />
</template>
