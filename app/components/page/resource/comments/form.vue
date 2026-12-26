<script lang="ts" setup>
const MAX_LENGTH = 1000;

defineProps<{ placeholder: string; submitLabel: string; autofocus?: boolean }>();
const emit = defineEmits<{ submit: [text: string]; cancel: [] }>();

const text = ref('');
const isOpen = ref(false);

const close = () => {
  text.value = '';
  isOpen.value = false;
};

const cancel = () => {
  close();
  emit('cancel');
};

const submit = () => {
  const comment = text.value.trim();
  if (!comment) return;

  close();
  emit('submit', comment);
};
</script>
<template>
  <form class="flex min-w-0 flex-1 flex-col gap-2" @submit.prevent="submit">
    <UTextarea
      v-model="text"
      :placeholder="placeholder"
      :aria-label="placeholder"
      :maxlength="MAX_LENGTH"
      :rows="1"
      :maxrows="10"
      :autofocus="autofocus"
      autoresize
      size="lg"
      class="w-full"
      @focus="isOpen = true"
      @keydown.esc="cancel"
    />

    <div v-if="isOpen" class="flex items-center justify-end gap-2">
      <span class="mr-auto text-xs text-muted tabular-nums">{{ text.length }} / {{ MAX_LENGTH }}</span>
      <UButton label="Cancel" color="neutral" variant="ghost" @click="cancel" />
      <UButton type="submit" :label="submitLabel" :disabled="!text.trim()" />
    </div>
  </form>
</template>
