<script lang="ts" setup>
import { formatDate } from '~/utils/format';
import { getSanctionAreas, getSanctionReason, sanctionLevels, type ListedSanction } from '~/utils/sanction';

const props = defineProps<{
  user: { id: string; name: string };
  sanction: ListedSanction;
  /** Without it, the details can only be read */
  canLift: boolean;
}>();
const emit = defineEmits<{ lifted: [] }>();

const isOpen = defineModel<boolean>('open', { default: false });

const { $api } = useNuxtApp();
const toast = useToast();

const isLifting = ref(false);

const label = computed(() => sanctionLevels[props.sanction.level].label);

const details = computed(() => {
  const { message, note, createdAt, expiresAt, level } = props.sanction;
  const end = expiresAt ? formatDate(expiresAt) : 'Permanent';

  return [
    { label: 'Reason', text: getSanctionReason(props.sanction) },
    { label: 'Restricted areas', text: getSanctionAreas(props.sanction) },
    { label: 'Since', text: formatDate(createdAt) },
    { label: 'Until', text: level === 'warning' ? 'Confirmed by the user' : end },
    { label: 'Message to the user', text: message },
    { label: 'Note', text: note },
  ].filter(({ text }) => text);
});

const lift = async () => {
  isLifting.value = true;

  try {
    await $api(`/user/${props.user.id}/sanction/${props.sanction.id}`, { method: 'DELETE' });
    toast.add({ title: `The ${label.value.toLowerCase()} of ${props.user.name} was lifted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not lift the ${label.value.toLowerCase()}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  isLifting.value = false;
  isOpen.value = false;
  emit('lifted');
};
</script>
<template>
  <AppConfirmModal
    v-model:open="isOpen"
    :title="`${label} of ${user.name}`"
    :confirm-label="`Lift ${label.toLowerCase()}`"
    confirm-color="primary"
    :loading="isLifting"
    :disabled="!canLift"
    @confirm="lift"
  >
    <dl class="flex flex-col gap-3 text-sm">
      <div v-for="entry in details" :key="entry.label">
        <dt class="text-muted">{{ entry.label }}</dt>
        <dd class="wrap-anywhere whitespace-pre-line text-toned">{{ entry.text }}</dd>
      </div>
    </dl>
  </AppConfirmModal>
</template>
