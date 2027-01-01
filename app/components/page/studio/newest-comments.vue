<script lang="ts" setup>
import type { CommentPreview } from '~/utils/comment';

const { $api } = useNuxtApp();
const { data, error, refresh } = await useAsyncData('studio-comments', () => $api<CommentPreview[]>('/studio/comments'));
</script>
<template>
  <UPageCard icon="fas:comments" title="Newest Comments">
    <AppLoadError v-if="error" title="Could not load the comments" @retry="refresh()" />
    <p v-else-if="!data?.length" class="text-sm text-muted">There are no comments on your uploads yet.</p>

    <ul v-else class="flex flex-col gap-5">
      <li v-for="comment in data" :key="comment.id">
        <PageResourceCommentsPreview :comment="comment" is-short />
      </li>
    </ul>
  </UPageCard>
</template>
