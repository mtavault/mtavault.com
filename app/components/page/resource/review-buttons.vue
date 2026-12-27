<script lang="ts" setup>
const props = defineProps<{
  resource: { id: string; name: string };
  /** Only the icons, for lists */
  compact?: boolean;
}>();

const emit = defineEmits<{ reviewed: [status: 'approved' | 'rejected'] }>();

const { $api } = useNuxtApp();
const toast = useToast();

const savingStatus = ref<'approved' | 'rejected'>();
const isRejectOpen = ref(false);

const review = async (status: 'approved' | 'rejected') => {
  if (savingStatus.value) return;

  savingStatus.value = status;

  try {
    await $api(`/upload/${props.resource.id}`, { method: 'PATCH', body: { status } });

    isRejectOpen.value = false;
    toast.add({ title: `${props.resource.name} ${status}`, icon: 'fas:check', color: 'success' });
    emit('reviewed', status);
  } catch (err: any) {
    toast.add({ title: 'Could not save your decision', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    savingStatus.value = undefined;
  }
};
</script>
<template>
  <div class="flex shrink-0 gap-2">
    <UButton
      icon="fas:check"
      :label="compact ? undefined : 'Approve'"
      :size="compact ? 'sm' : undefined"
      variant="solid"
      :title="compact ? 'Approve' : undefined"
      :aria-label="`Approve ${resource.name}`"
      :disabled="!!savingStatus"
      :loading="savingStatus === 'approved'"
      @click="review('approved')"
    />
    <UButton
      icon="fas:xmark"
      :label="compact ? undefined : 'Reject'"
      :size="compact ? 'sm' : undefined"
      color="error"
      :title="compact ? 'Reject' : undefined"
      :aria-label="`Reject ${resource.name}`"
      :disabled="!!savingStatus"
      @click="isRejectOpen = true"
    />

    <UModal
      v-model:open="isRejectOpen"
      :title="`Reject ${resource.name}?`"
      description="This deletes the upload and its files. The author is not notified."
      :dismissible="!savingStatus"
      :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
    >
      <template #footer>
        <UButton label="Cancel" color="neutral" variant="ghost" :disabled="!!savingStatus" @click="isRejectOpen = false" />
        <UButton label="Reject and delete" color="error" variant="solid" :loading="savingStatus === 'rejected'" @click="review('rejected')" />
      </template>
    </UModal>
  </div>
</template>
