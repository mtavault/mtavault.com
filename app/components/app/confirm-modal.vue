<script lang="ts" setup>
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    confirmLabel: string;
    /** Red is for everything that takes something away */
    confirmColor?: 'error' | 'primary';
    /** Keeps it open until the action is done */
    loading?: boolean;
    /** While something is still missing */
    disabled?: boolean;
  }>(),
  { confirmColor: 'error' },
);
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
      <UButton :label="confirmLabel" :color="confirmColor" variant="solid" :disabled="disabled" :loading="loading" @click="emit('confirm')" />
    </template>
  </UModal>
</template>
