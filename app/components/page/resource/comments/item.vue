<script lang="ts" setup>
import { formatTimeAgo } from '~/utils/format';
import type { Comment, CommentPage } from '~/utils/comment';
import { commentReportReasons } from '~/utils/report';
import { useCommentList } from '~/composables/useCommentList';
import { useUserSession } from '~/composables/useUserSession';

const props = defineProps<{ resourceId: string; isReply?: boolean }>();
const comment = defineModel<Comment>({ required: true });
const emit = defineEmits<{
  /** How many comments were added or removed */
  count: [change: number];
  deleted: [];
  /** Replies can't have replies, so the comment above them handles it */
  reply: [];
}>();

const { $api } = useNuxtApp();
const { loggedIn } = useUserSession();
const toast = useToast();

const name = computed(() => comment.value.user?.displayName || comment.value.user?.username || 'Deleted user');
const profile = computed(() => (comment.value.user ? { name: 'users-username', params: { username: comment.value.user.username } } : undefined));

const hasLogin = (action: string) => {
  if (loggedIn.value) return true;

  toast.add({ id: 'comment-login', title: `Log in to ${action}`, description: 'You can log in with Discord at the top of the page.', icon: 'fas:comment' });
  return false;
};

const isLiking = ref(false);

const setLike = (isLiked: boolean) => {
  comment.value = { ...comment.value, isLiked, likes: comment.value.likes + (isLiked ? 1 : -1) };
};

const toggleLike = async () => {
  if (!hasLogin('like this') || isLiking.value) return;

  const isLiked = !comment.value.isLiked;
  isLiking.value = true;
  setLike(isLiked);

  try {
    await $api(`/comment/${comment.value.id}/like`, { method: isLiked ? 'PUT' : 'DELETE' });
  } catch (err: any) {
    setLike(!isLiked);
    toast.add({ title: 'Could not save your like', description: err?.data?.message ?? 'Please try again.', icon: 'fas:heart-crack', color: 'error' });
  } finally {
    isLiking.value = false;
  }
};

const showReplies = ref(false);
const {
  comments: replies,
  hasMore,
  isLoading,
  hasFailed,
  reset: loadReplies,
  loadMore,
  add: addReply,
  update: updateReply,
  remove: removeReply,
} = useCommentList((offset) => $api<CommentPage>(`/comment/${comment.value.id}/replies`, { query: { offset } }), 'end');

const repliesLabel = computed(() => `${comment.value.replyCount} ${comment.value.replyCount === 1 ? 'reply' : 'replies'}`);

const changeReplyCount = (change: number) => {
  comment.value = { ...comment.value, replyCount: comment.value.replyCount + change };
  emit('count', change);
};

const toggleReplies = () => {
  showReplies.value = !showReplies.value;
  if (showReplies.value && !replies.value.length) loadReplies();
};

/** Username the reply starts with, empty for a reply to the comment itself */
const replyTo = ref<string>();

const openReply = (username = '') => {
  if (hasLogin('reply')) replyTo.value = username;
};

const sendReply = async (text: string) => {
  const reply = await $api<Comment>(`/resource/${props.resourceId}/comments`, { method: 'POST', body: { text, parentId: comment.value.id } });

  if (!replies.value.length && comment.value.replyCount) await loadReplies();

  addReply(reply);
  changeReplyCount(1);
  showReplies.value = true;
};

const onReplyDeleted = (reply: Comment) => {
  removeReply(reply.id);
  changeReplyCount(-1);
};

const isEditing = ref(false);

const saveEdit = async (text: string) => {
  comment.value = await $api<Comment>(`/comment/${comment.value.id}`, { method: 'PATCH', body: { text } });
};

const isConfirming = ref(false);
const isDeleting = ref(false);

const remove = async () => {
  isDeleting.value = true;

  try {
    await $api(`/comment/${comment.value.id}`, { method: 'DELETE' });

    isConfirming.value = false;
    emit('deleted');
  } catch (err: any) {
    toast.add({ title: 'Could not delete the comment', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isDeleting.value = false;
  }
};

const isReporting = ref(false);
/** Hardly ever needed, so the dialog is only created when it's opened */
const hasReportDialog = ref(false);

const openReport = () => {
  if (!hasLogin('report this')) return;

  hasReportDialog.value = true;
  isReporting.value = true;
};

const sendReport = (report: { reason: string; message: string }) => $api(`/comment/${comment.value.id}/report`, { method: 'POST', body: report });

const menuItems = computed(() => [
  ...(comment.value.canEdit ? [{ label: 'Edit', icon: 'fas:pen', onSelect: () => (isEditing.value = true) }] : []),
  ...(comment.value.canDelete
    ? [{ label: 'Delete', icon: 'fas:trash', color: 'error' as const, onSelect: () => (isConfirming.value = true) }]
    : [{ label: 'Report', icon: 'fas:flag', onSelect: openReport }]),
]);
</script>
<template>
  <article class="flex gap-3">
    <AppAvatar :src="comment.user?.avatarUrl" :size="isReply ? 'sm' : 'lg'" />

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <ULink v-if="profile" raw :to="profile" class="font-semibold text-highlighted underline-offset-2 hover:underline focus-visible:underline">{{ name }}</ULink>
        <span v-else class="font-semibold text-muted">{{ name }}</span>
        <UBadge v-if="comment.isAuthor" label="Author" variant="soft" size="sm" class="rounded-full px-2" />
        <span class="text-xs text-muted">
          <time :datetime="comment.createdAt" :title="new Date(comment.createdAt).toLocaleString('en-US')">{{ formatTimeAgo(comment.createdAt) }}</time>
          <template v-if="comment.editedAt"> (edited)</template>
        </span>
      </div>

      <PageResourceCommentsForm v-if="isEditing" placeholder="Edit your comment" submit-label="Save" :initial-text="comment.text" autofocus :send="saveEdit" class="mt-1" @close="isEditing = false" />
      <PageResourceCommentsText v-else :text="comment.text" :mentions="comment.mentions" />

      <div v-if="!isEditing" class="-ml-2 flex items-center gap-1">
        <UButton
          icon="fas:heart"
          :label="String(comment.likes)"
          :aria-label="`Like the comment of ${name}, ${comment.likes} likes`"
          :aria-pressed="comment.isLiked"
          color="neutral"
          variant="ghost"
          size="sm"
          class="tabular-nums"
          :class="comment.isLiked ? 'text-highlighted' : 'text-muted'"
          :ui="{ leadingIcon: ['size-3.5', comment.isLiked && 'text-rose-400'] }"
          @click="toggleLike"
        />
        <UButton label="Reply" :aria-label="`Reply to ${name}`" color="neutral" variant="ghost" size="sm" class="text-muted" @click="isReply ? emit('reply') : openReply()" />
        <UDropdownMenu :items="menuItems" :content="{ align: 'start' }">
          <UButton icon="fas:ellipsis" :aria-label="`Options for the comment of ${name}`" color="neutral" variant="ghost" size="sm" class="text-muted" />
        </UDropdownMenu>
      </div>

      <template v-if="comment.replyCount">
        <UButton
          :label="showReplies ? `Hide ${repliesLabel}` : `Show ${repliesLabel}`"
          :icon="showReplies ? 'fas:chevron-up' : 'fas:chevron-down'"
          :aria-expanded="showReplies"
          variant="ghost"
          size="sm"
          class="-ml-2 self-start"
          :ui="{ leadingIcon: 'size-3' }"
          @click="toggleReplies"
        />

        <div v-if="showReplies" class="mt-2 flex flex-col gap-4">
          <ul v-if="replies.length" class="flex flex-col gap-4">
            <li v-for="reply in replies" :key="reply.id">
              <PageResourceCommentsItem
                :model-value="reply"
                :resource-id="resourceId"
                is-reply
                @update:model-value="updateReply"
                @reply="openReply(reply.user?.username)"
                @deleted="onReplyDeleted(reply)"
              />
            </li>
          </ul>

          <PageResourceCommentsMore :has-more="hasMore" :is-loading="isLoading" :has-failed="hasFailed" label="Show more replies" @load="replies.length ? loadMore() : loadReplies()" />
        </div>
      </template>

      <!-- The key starts with the new name when someone else is answered -->
      <PageResourceCommentsForm
        v-if="replyTo !== undefined"
        :key="replyTo"
        :placeholder="`Reply to ${replyTo || name}`"
        submit-label="Reply"
        :initial-text="replyTo && `@${replyTo} `"
        autofocus
        :send="sendReply"
        class="mt-2"
        @close="replyTo = undefined"
      />
    </div>

    <AppConfirmModal
      v-if="comment.canDelete"
      v-model:open="isConfirming"
      title="Delete this comment?"
      :description="comment.replyCount ? `This also deletes ${repliesLabel}. This action cannot be undone.` : 'This action cannot be undone.'"
      confirm-label="Delete"
      :loading="isDeleting"
      @confirm="remove"
    />
    <AppReportModal v-else-if="hasReportDialog" v-model:open="isReporting" :title="`Report the comment of ${name}`" :reasons="commentReportReasons" :send="sendReport" />
  </article>
</template>
