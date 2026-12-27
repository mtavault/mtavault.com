import type { Comment, CommentPage } from '~/utils/comment';

/** A list that loads page by page. New comments of the user stay at one end, no matter how it is sorted. */
export const useCommentList = (load: (offset: number) => Promise<CommentPage>, addTo: 'start' | 'end') => {
  const loaded = ref<Comment[]>([]);
  const added = ref<Comment[]>([]);
  const hasMore = ref(false);
  const isLoading = ref(false);
  const hasFailed = ref(false);
  let lastRequest = 0;

  const comments = computed(() => (addTo === 'start' ? [...added.value, ...loaded.value] : [...loaded.value, ...added.value]));

  const fetchPage = async (offset: number) => {
    const request = ++lastRequest;
    isLoading.value = true;
    hasFailed.value = false;

    try {
      const page = await load(offset);
      // The order was changed in the meantime
      if (request !== lastRequest) return;

      if (!offset) loaded.value = [];

      // Pages overlap when someone else commented in between
      const knownIds = new Set(comments.value.map((comment) => comment.id));
      loaded.value.push(...page.data.filter((comment) => !knownIds.has(comment.id)));
      hasMore.value = page.hasMore;
    } catch {
      if (request === lastRequest) hasFailed.value = true;
    } finally {
      if (request === lastRequest) isLoading.value = false;
    }
  };

  /** Starts again with the first page */
  const reset = () => {
    added.value = [];

    return fetchPage(0);
  };

  const loadMore = () => fetchPage(loaded.value.length);

  const add = (comment: Comment) => {
    if (comments.value.some((other) => other.id === comment.id)) return;

    if (addTo === 'start') added.value.unshift(comment);
    else added.value.push(comment);
  };

  const update = (comment: Comment) => {
    const replace = (other: Comment) => (other.id === comment.id ? comment : other);

    loaded.value = loaded.value.map(replace);
    added.value = added.value.map(replace);
  };

  const remove = (id: string) => {
    loaded.value = loaded.value.filter((comment) => comment.id !== id);
    added.value = added.value.filter((comment) => comment.id !== id);
  };

  return { comments, hasMore, isLoading, hasFailed, reset, loadMore, add, update, remove };
};
