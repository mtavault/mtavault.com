<script lang="ts" setup>
import { createMockComments, type Comment } from '~/utils/mock-comments';

type Sort = 'top' | 'newest';

const sortOptions: { label: string; value: Sort }[] = [
  { label: 'Top comments', value: 'top' },
  { label: 'Newest first', value: 'newest' },
];

// Only a preview of the design, nothing is saved
const comments = ref(createMockComments());
const sort = ref<Sort>('top');

const total = computed(() => comments.value.reduce((sum, comment) => sum + 1 + (comment.replies?.length ?? 0), 0));

// Liking a comment must not move it away from the cursor, so the order is only updated when something else changes
const order = ref<string[]>([]);
const updateOrder = () => {
  const sorted = [...comments.value].sort((a, b) => (sort.value === 'top' && b.likes - a.likes) || b.createdAt.localeCompare(a.createdAt));

  order.value = sorted.map((comment) => comment.id);
};

updateOrder();
watch(sort, updateOrder);

const sortedComments = computed(() => order.value.flatMap((id) => comments.value.find((comment) => comment.id === id) ?? []));

const createComment = (text: string): Comment => ({ id: crypto.randomUUID(), name: 'You', text, createdAt: new Date().toISOString(), likes: 0 });

/** Always on top, so it's visible right after sending it */
const addComment = (text: string) => {
  const comment = createComment(text);

  comments.value.push(comment);
  order.value.unshift(comment.id);
};

const updateComment = (comment: Comment) => {
  comments.value = comments.value.map((other) => (other.id === comment.id ? comment : other));
};

const addReply = (comment: Comment, text: string) => updateComment({ ...comment, replies: [...(comment.replies ?? []), createComment(text)] });
</script>
<template>
  <UPageCard :ui="{ container: 'gap-y-6 lg:block lg:space-y-6' }">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-lg! font-semibold text-highlighted">{{ total }} {{ total === 1 ? 'Comment' : 'Comments' }}</h3>
      <USelect v-model="sort" :items="sortOptions" icon="fas:arrow-down-wide-short" aria-label="Sort comments" class="w-44" />
    </div>

    <div class="flex gap-3">
      <UAvatar text="Y" size="lg" alt="" />
      <PageResourceCommentsForm placeholder="Add a comment" submit-label="Comment" @submit="addComment" />
    </div>

    <ul class="flex flex-col gap-6">
      <li v-for="comment in sortedComments" :key="comment.id">
        <PageResourceCommentsItem :model-value="comment" @update:model-value="updateComment" @reply="(text) => addReply(comment, text)" />
      </li>
    </ul>
  </UPageCard>
</template>
