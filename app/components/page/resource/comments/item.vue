<script lang="ts" setup>
import { formatAge } from '~/utils/format';
import type { Comment } from '~/utils/mock-comments';

defineProps<{ isReply?: boolean }>();
const comment = defineModel<Comment>({ required: true });
const emit = defineEmits<{ reply: [text: string] }>();

const isReplying = ref(false);
const showReplies = ref(false);

const replies = computed(() => comment.value.replies ?? []);
const repliesLabel = computed(() => `${replies.value.length} ${replies.value.length === 1 ? 'reply' : 'replies'}`);

const toggleLike = () => {
  const isLiked = !comment.value.isLiked;

  comment.value = { ...comment.value, isLiked, likes: comment.value.likes + (isLiked ? 1 : -1) };
};

const updateReply = (reply: Comment) => {
  comment.value = { ...comment.value, replies: replies.value.map((other) => (other.id === reply.id ? reply : other)) };
};

const sendReply = (text: string) => {
  isReplying.value = false;
  showReplies.value = true;
  emit('reply', text);
};
</script>
<template>
  <article class="flex gap-3">
    <UAvatar :text="comment.name[0]!.toUpperCase()" :size="isReply ? 'sm' : 'lg'" alt="" />

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span class="font-semibold text-highlighted">{{ comment.name }}</span>
        <UBadge v-if="comment.isAuthor" label="Author" variant="soft" size="sm" class="rounded-full px-2" />
        <time class="text-xs text-muted" :datetime="comment.createdAt">{{ formatAge(comment.createdAt) }}</time>
      </div>

      <p class="text-sm wrap-break-word whitespace-pre-line text-default">{{ comment.text }}</p>

      <div class="-ml-2 flex items-center gap-1">
        <UButton
          icon="fas:heart"
          :label="String(comment.likes)"
          :aria-label="`Like the comment of ${comment.name}, ${comment.likes} likes`"
          :aria-pressed="Boolean(comment.isLiked)"
          color="neutral"
          variant="ghost"
          size="sm"
          class="tabular-nums"
          :class="comment.isLiked ? 'text-highlighted' : 'text-muted'"
          :ui="{ leadingIcon: ['size-3.5', comment.isLiked && 'text-red-400'] }"
          @click="toggleLike"
        />
        <UButton v-if="!isReply" label="Reply" color="neutral" variant="ghost" size="sm" class="text-muted" @click="isReplying = !isReplying" />
      </div>

      <PageResourceCommentsForm v-if="isReplying" :placeholder="`Reply to ${comment.name}`" submit-label="Reply" autofocus class="mt-1" @submit="sendReply" @cancel="isReplying = false" />

      <template v-if="replies.length">
        <UButton
          :label="showReplies ? `Hide ${repliesLabel}` : `Show ${repliesLabel}`"
          :icon="showReplies ? 'fas:chevron-up' : 'fas:chevron-down'"
          :aria-expanded="showReplies"
          variant="ghost"
          size="sm"
          class="-ml-2 self-start"
          :ui="{ leadingIcon: 'size-3' }"
          @click="showReplies = !showReplies"
        />

        <ul v-if="showReplies" class="mt-2 flex flex-col gap-4">
          <li v-for="reply in replies" :key="reply.id">
            <PageResourceCommentsItem :model-value="reply" is-reply @update:model-value="updateReply" />
          </li>
        </ul>
      </template>
    </div>
  </article>
</template>
