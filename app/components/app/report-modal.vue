<script lang="ts" setup>
import { MAX_REPORT_LENGTH, type ReasonLook } from '~/utils/report';

const props = defineProps<{
  title: string;
  reasons: Record<string, ReasonLook>;
  send: (report: { reason: string; message: string }) => Promise<unknown>;
}>();

const isOpen = defineModel<boolean>('open', { default: false });

const toast = useToast();
const formId = useId();

const items = computed(() => Object.entries(props.reasons).map(([value, { label, hint }]) => ({ value, label, description: hint })));

const isSending = ref(false);
const reason = ref<string>();
const message = ref('');

const isMessageRequired = computed(() => !!props.reasons[reason.value ?? '']?.isMessageRequired);
const isComplete = computed(() => !!reason.value && (!isMessageRequired.value || !!message.value.trim()));

const submit = async () => {
  if (!reason.value || !isComplete.value || isSending.value) return;

  isSending.value = true;

  try {
    await props.send({ reason: reason.value, message: message.value });
    toast.add({ title: 'Report sent', description: 'Thank you. Your report will be reviewed.', icon: 'fas:check', color: 'success' });
    isOpen.value = false;
    reason.value = undefined;
    message.value = '';
  } catch (err: any) {
    toast.add({ title: 'Could not send your report', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSending.value = false;
  }
};
</script>
<template>
  <UModal
    v-model:open="isOpen"
    :title="title"
    description="Your report and your name are only visible to administrators."
    :dismissible="!isSending"
    :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
  >
    <template #body>
      <form :id="formId" class="flex flex-col gap-6" @submit.prevent="submit">
        <URadioGroup v-model="reason" :items="items" legend="Reason for the report" size="lg" />

        <UFormField
          v-if="reason"
          :label="reasons[reason]?.question"
          :hint="`${message.length} / ${MAX_REPORT_LENGTH}`"
          :required="isMessageRequired"
          :help="isMessageRequired ? undefined : 'Optional'"
          :ui="{ hint: 'whitespace-nowrap' }"
        >
          <UTextarea v-model="message" :maxlength="MAX_REPORT_LENGTH" :rows="3" autoresize size="lg" class="w-full" />
        </UFormField>
      </form>
    </template>
    <template #footer>
      <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isSending" @click="isOpen = false" />
      <UButton type="submit" :form="formId" label="Send report" icon="fas:flag" variant="solid" :disabled="!isComplete" :loading="isSending" />
    </template>
  </UModal>
</template>
