<script lang="ts" setup>
import type { Comment, CommentPage } from '~/utils/comment';
import { useCommentList } from '~/composables/useCommentList';
import { useDiscordLogin } from '~/composables/useDiscordLogin';
import { useUserSession } from '~/composables/useUserSession';

type Sort = 'top' | 'newest';

const props = defineProps<{ resourceId: string }>();

const sortOptions: { label: string; value: Sort }[] = [
  { label: 'Top comments', value: 'top' },
  { label: 'Newest first', value: 'newest' },
];

const { $api } = useNuxtApp();
const { ready, loggedIn, user } = useUserSession();
const login = useDiscordLogin();

const sort = ref<Sort>('top');
const total = ref<number>();

const load = async (offset: number) => {
  const page = await $api<CommentPage & { total: number }>(`/resource/${props.resourceId}/comments`, { query: { sort: sort.value, offset } });
  total.value = page.total;

  return page;
};

const { comments, hasMore, isLoading, hasFailed, reset, loadMore, add, update, remove } = useCommentList(load, 'start');

// Below everything else, so the page doesn't have to wait for them
onMounted(reset);
watch(sort, reset);

const changeTotal = (change: number) => {
  total.value = Math.max(0, (total.value ?? 0) + change);
};

const send = async (text: string) => {
  add(await $api<Comment>(`/resource/${props.resourceId}/comments`, { method: 'POST', body: { text } }));
  changeTotal(1);
};

const onDeleted = (comment: Comment) => {
  remove(comment.id);
  changeTotal(-1 - comment.replyCount);
};
</script>
<template>
  <UPageCard :ui="{ container: 'gap-y-6 lg:block lg:space-y-6' }">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-lg! font-semibold text-highlighted">{{ total || '' }} {{ total === 1 ? 'Comment' : 'Comments' }}</h3>
      <USelect v-if="total" v-model="sort" :items="sortOptions" icon="fas:arrow-down-wide-short" aria-label="Sort comments" class="w-44" />
    </div>

    <div v-if="loggedIn" class="flex gap-3">
      <AppAvatar :user-id="user?.id" size="lg" />
      <PageResourceCommentsForm placeholder="Add a comment" submit-label="Comment" :send="send" />
    </div>
    <div v-else-if="ready" class="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-elevated px-4 py-3 text-sm text-muted">
      Log in to write a comment.
      <UButton label="Log in with Discord" icon="fab:discord" color="neutral" @click="login" />
    </div>

    <ul v-if="comments.length" class="flex flex-col gap-6">
      <li v-for="comment in comments" :key="comment.id">
        <PageResourceCommentsItem :model-value="comment" :resource-id="resourceId" @update:model-value="update" @count="changeTotal" @deleted="onDeleted(comment)" />
      </li>
    </ul>
    <p v-else-if="total === 0 && !isLoading && !hasFailed" class="py-4 text-center text-sm text-muted">No comments yet. Be the first to write one!</p>

    <div v-if="isLoading || hasFailed || hasMore" class="flex justify-center">
      <PageResourceCommentsMore :has-more="hasMore" :is-loading="isLoading" :has-failed="hasFailed" label="Show more comments" @load="comments.length ? loadMore() : reset()" />
    </div>
  </UPageCard>
</template>
