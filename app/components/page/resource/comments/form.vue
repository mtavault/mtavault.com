<script lang="ts" setup>
import { MAX_COMMENT_LENGTH } from '~/utils/comment';
import { useMentionSuggestions } from '~/composables/useMentionSuggestions';

const props = defineProps<{
  placeholder: string;
  submitLabel: string;
  initialText?: string;
  autofocus?: boolean;
  /** The text stays in the form if this fails */
  send: (text: string) => Promise<unknown>;
}>();

const emit = defineEmits<{ close: [] }>();

const toast = useToast();
const listId = useId();

const text = ref(props.initialText ?? '');
const isOpen = ref(false);
const isSending = ref(false);

const field = useTemplateRef('field');
const getTextarea = () => field.value?.textareaRef;
const { users, activeIndex, isOpen: hasSuggestions, update: updateSuggestions, select, close: closeSuggestions, onKeydown: onSuggestionKeydown } = useMentionSuggestions(text, getTextarea);

const canSend = computed(() => Boolean(text.value.trim()) && !isSending.value);

const close = () => {
  text.value = props.initialText ?? '';
  isOpen.value = false;
  getTextarea()?.blur();
  emit('close');
};

const submit = async () => {
  if (!canSend.value) return;

  isSending.value = true;

  try {
    await props.send(text.value);
    close();
  } catch (err: any) {
    toast.add({ title: 'Could not save your comment', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSending.value = false;
  }
};

const onKeydown = (event: KeyboardEvent) => {
  if (onSuggestionKeydown(event)) return;

  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    submit();
  }

  // Must not throw away what was already written
  if (event.key === 'Escape' && text.value === (props.initialText ?? '')) close();
};

onMounted(() => {
  if (!props.autofocus) return;

  const textarea = getTextarea();
  textarea?.focus();
  textarea?.setSelectionRange(text.value.length, text.value.length);
});
</script>
<template>
  <form class="flex min-w-0 flex-1 flex-col gap-2" @submit.prevent="submit">
    <div class="relative">
      <UTextarea
        ref="field"
        v-model="text"
        :placeholder="placeholder"
        :aria-label="placeholder"
        :maxlength="MAX_COMMENT_LENGTH"
        :rows="1"
        :maxrows="10"
        :readonly="isSending"
        autoresize
        size="lg"
        class="w-full"
        aria-autocomplete="list"
        :aria-controls="hasSuggestions ? listId : undefined"
        :aria-activedescendant="hasSuggestions ? `${listId}-${activeIndex}` : undefined"
        @focus="isOpen = true"
        @input="updateSuggestions"
        @click="updateSuggestions"
        @blur="closeSuggestions"
        @keydown="onKeydown"
      />

      <!-- The textarea keeps the focus, so it is not a menu -->
      <ul
        v-if="hasSuggestions"
        :id="listId"
        role="listbox"
        aria-label="Users to mention"
        class="absolute top-full left-0 z-30 mt-1 w-72 max-w-full rounded-lg bg-(--surface-solid) p-1 shadow-xl shadow-black/50 ring ring-accented"
      >
        <li
          v-for="(user, index) in users"
          :id="`${listId}-${index}`"
          :key="user.id"
          role="option"
          :aria-selected="index === activeIndex"
          class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm"
          :class="{ 'bg-elevated': index === activeIndex }"
          @mousemove="activeIndex = index"
          @mousedown.prevent
          @click="select(user)"
        >
          <AppAvatar :src="user.avatarUrl" size="xs" />
          <span class="truncate font-medium text-highlighted">{{ user.displayName || user.username }}</span>
          <span class="truncate text-xs text-muted">@{{ user.username }}</span>
        </li>
      </ul>
    </div>

    <div v-if="isOpen" class="flex items-center justify-end gap-2">
      <span class="mr-auto text-xs text-muted tabular-nums">{{ text.length }} / {{ MAX_COMMENT_LENGTH }}</span>
      <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isSending" @click="close" />
      <UButton type="submit" :label="submitLabel" :disabled="!canSend" :loading="isSending" />
    </div>
  </form>
</template>
