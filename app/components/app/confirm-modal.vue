<script lang="ts" setup>
defineProps<{
  title: string;
  description?: string;
  confirmLabel: string;
  /** Keeps it open until the action is done */
  loading?: boolean;
}>();
const emit = defineEmits<{ confirm: [] }>();

const isOpen = defineModel<boolean>('open', { default: false });
</script>
<template>
  <UModal v-model:open="isOpen" :title="title" :description="description" :dismissible="!loading" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
    <template v-if="$slots.default" #body>
      <slot />
    </template>
    <template #footer>
      <UButton label="Cancel" color="neutral" variant="ghost" :disabled="loading" @click="isOpen = false" />
      <UButton :label="confirmLabel" color="error" variant="solid" :loading="loading" @click="emit('confirm')" />
    </template>
  </UModal>
</template>
