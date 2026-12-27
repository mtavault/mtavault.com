import type { CommentUser } from '~/utils/comment';

// The part of a mention before the cursor
const UNFINISHED_MENTION = /(?<![\w.@])@([\w.]{1,32})$/;

/** Suggests users while a mention is typed into the textarea */
export const useMentionSuggestions = (text: Ref<string>, getTextarea: () => HTMLTextAreaElement | null | undefined) => {
  const { $api } = useNuxtApp();

  const search = ref('');
  const users = ref<CommentUser[]>([]);
  const activeIndex = ref(0);

  const isOpen = computed(() => Boolean(search.value && users.value.length));

  const close = () => {
    search.value = '';
    users.value = [];
  };

  const loadUsers = useDebounceFn(async () => {
    const searched = search.value;
    if (!searched) return;

    const found = await $api<CommentUser[]>('/comment/mentionable', { query: { search: searched } }).catch(() => []);
    // Something else was typed in the meantime
    if (searched !== search.value) return;

    users.value = found;
    activeIndex.value = 0;
  }, 200);

  /** Has to run after everything that can move the cursor */
  const update = () => {
    const textarea = getTextarea();
    // The input event comes before the text is updated
    const typed = textarea?.value.slice(0, textarea.selectionStart).match(UNFINISHED_MENTION)?.[1];
    if (!typed) return close();

    search.value = typed;
    loadUsers();
  };

  const select = async (user: CommentUser) => {
    const textarea = getTextarea();
    if (!textarea) return;

    const cursor = textarea.selectionStart;
    const before = `${text.value.slice(0, cursor).replace(UNFINISHED_MENTION, '')}@${user.username} `;

    text.value = before + text.value.slice(cursor).replace(/^ /, '');
    close();

    await nextTick();
    textarea.focus();
    textarea.setSelectionRange(before.length, before.length);
  };

  const move = (step: number) => {
    activeIndex.value = (activeIndex.value + step + users.value.length) % users.value.length;
  };

  const keys: Record<string, () => void> = {
    ArrowDown: () => move(1),
    ArrowUp: () => move(-1),
    Enter: () => select(users.value[activeIndex.value]!),
    Tab: () => select(users.value[activeIndex.value]!),
    Escape: close,
  };

  /** Returns true if the key was used by the list */
  const onKeydown = (event: KeyboardEvent) => {
    const action = isOpen.value && !event.isComposing && !event.shiftKey && !event.ctrlKey && !event.metaKey ? keys[event.key] : undefined;
    if (!action) return false;

    event.preventDefault();
    action();

    return true;
  };

  return { users, activeIndex, isOpen, update, select, close, onKeydown };
};
