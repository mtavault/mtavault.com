<script lang="ts" setup>
import { formatTimeAgo } from '~/utils/format';
import type { CommentUser } from '~/utils/comment';
import type { VariantType } from '~/utils/resource';

type NewestComment = { id: string; text: string; mentions: string[]; createdAt: string; user: CommentUser | null; resource: { id: string; name: string; type: VariantType; sfu: string } };

const { $api } = useNuxtApp();
const { data, error, refresh } = await useAsyncData('studio-comments', () => $api<NewestComment[]>('/studio/comments'));

const getName = (user: CommentUser | null) => user?.displayName || user?.username || 'Deleted user';
</script>
<template>
  <UPageCard icon="fas:comments" title="Newest Comments">
    <AppLoadError v-if="error" title="Could not load the comments" @retry="refresh()" />
    <p v-else-if="!data?.length" class="text-sm text-muted">There are no comments on your uploads yet.</p>

    <ul v-else class="flex flex-col gap-5">
      <li v-for="comment in data" :key="comment.id" class="flex gap-3">
        <AppAvatar :src="comment.user?.avatarUrl" />

        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <p class="text-sm wrap-anywhere text-muted">
            <ULink v-if="comment.user" raw :to="{ name: 'users-username', params: { username: comment.user.username } }" class="font-semibold text-highlighted hover:underline">{{
              getName(comment.user)
            }}</ULink>
            <span v-else class="font-semibold">{{ getName(null) }}</span>
            on
            <ResourceLink :id="comment.resource.sfu || comment.resource.id" :type="comment.resource.type" class="font-medium text-toned hover:underline">{{ comment.resource.name }}</ResourceLink>
            •
            <time :datetime="comment.createdAt" class="text-xs whitespace-nowrap">{{ formatTimeAgo(comment.createdAt) }}</time>
          </p>
          <div class="line-clamp-3">
            <PageResourceCommentsText :text="comment.text" :mentions="comment.mentions" />
          </div>
        </div>
      </li>
    </ul>
  </UPageCard>
</template>
