<script lang="ts" setup>
import type { CommentPreview } from '~/utils/comment';
import { formatTimeAgo } from '~/utils/format';

defineProps<{
  comment: CommentPreview;
  /** Cuts off long texts */
  isShort?: boolean;
}>();
</script>
<template>
  <div class="flex gap-3">
    <AppAvatar :src="comment.user?.avatarUrl" />

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <p class="text-sm wrap-anywhere text-muted">
        <ULink v-if="comment.user" raw :to="{ name: 'users-username', params: { username: comment.user.username } }" class="font-semibold text-highlighted hover:underline">{{
          comment.user.displayName || comment.user.username
        }}</ULink>
        <span v-else class="font-semibold">Deleted user</span>
        <template v-if="comment.resource">
          on
          <ResourceLink :id="comment.resource.sfu || comment.resource.id" :type="comment.resource.type" class="font-medium text-toned hover:underline">{{ comment.resource.name }}</ResourceLink>
        </template>
        •
        <time :datetime="comment.createdAt" class="text-xs whitespace-nowrap">{{ formatTimeAgo(comment.createdAt) }}</time>
      </p>
      <div :class="{ 'line-clamp-3': isShort }">
        <PageResourceCommentsText :text="comment.text" :mentions="comment.mentions" />
      </div>
    </div>

    <slot />
  </div>
</template>
