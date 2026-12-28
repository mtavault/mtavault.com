<script lang="ts" setup>
import type { AwardedUser } from '~/utils/award';

defineProps<{
  user: AwardedUser;
  /** Names the user publishes under */
  authors?: string[];
}>();
</script>
<template>
  <div class="flex min-w-0 items-center gap-2.5">
    <AppAvatar :user-id="user.userId" size="lg" />

    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-medium text-highlighted" :title="user.name">{{ user.name }}</p>
      <p class="truncate text-xs text-muted">{{ [user.username, ...(authors ?? [])].join(' • ') }}</p>
    </div>

    <slot />
  </div>
</template>
