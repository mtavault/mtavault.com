<script lang="ts" setup>
import { useUserSession } from '~/composables/useUserSession';
import { MAX_REPORT_LENGTH, reportReasons, type ReportReason } from '~/utils/report';
import type { VariantType } from '~/utils/resource';

const props = defineProps<{
  resource: { id: string; type: VariantType; name: string };
}>();

const { $api } = useNuxtApp();
const { loggedIn } = useUserSession();
const toast = useToast();

const reasons = Object.entries(reportReasons).map(([value, { label, hint }]) => ({ value, label, description: hint }));

const isOpen = ref(false);
const isSending = ref(false);
const reason = ref<ReportReason>();
const message = ref('');

const open = () => {
  if (!loggedIn.value) {
    toast.add({ id: 'report-login', title: 'Log in to report this', description: 'You can log in with Discord at the top of the page.', icon: 'fas:flag', color: 'neutral' });
    return;
  }

  isOpen.value = true;
};

const send = async () => {
  if (!reason.value || isSending.value) return;

  isSending.value = true;

  try {
    await $api('/report', { method: 'POST', body: { resourceId: props.resource.id, reason: reason.value, message: message.value } });
    toast.add({ title: 'Report sent', description: 'Thank you! The team will take a look.', icon: 'fas:check', color: 'success' });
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
  <UButton icon="fas:flag" color="neutral" variant="ghost" class="px-3 py-3 text-muted" :title="`Report this ${resource.type}`" :aria-label="`Report this ${resource.type}`" @click="open" />

  <UModal
    v-model:open="isOpen"
    :title="`Report ${resource.name}`"
    description="Only the team sees your report and who sent it."
    :dismissible="!isSending"
    :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
  >
    <template #body>
      <form id="report-form" class="flex flex-col gap-6" @submit.prevent="send">
        <URadioGroup v-model="reason" :items="reasons" legend="What is wrong with it?" size="lg" />

        <UFormField v-if="reason" :label="reportReasons[reason].question" :hint="`${message.length} / ${MAX_REPORT_LENGTH}`" help="Optional">
          <UTextarea v-model="message" :maxlength="MAX_REPORT_LENGTH" :rows="3" autoresize size="lg" class="w-full" />
        </UFormField>
      </form>
    </template>
    <template #footer>
      <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isSending" @click="isOpen = false" />
      <UButton type="submit" form="report-form" label="Send report" icon="fas:flag" variant="solid" :disabled="!reason" :loading="isSending" />
    </template>
  </UModal>
</template>
