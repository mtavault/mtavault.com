<script lang="ts" setup>
import type { CommentUser } from '~/utils/comment';

const props = defineProps<{ user: CommentUser | null; size: 'xs' | 'sm' | 'lg' }>();

const initial = computed(() => (props.user?.displayName || props.user?.username || '?')[0]!.toUpperCase());
</script>
<template>
  <!-- The name is always next to it -->
  <UAvatar :src="user ? `/.avatars/${user.id}.webp` : undefined" provider="cdn" :text="initial" :size="size" alt="" />
</template>
