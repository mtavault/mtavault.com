<script lang="ts" setup>
import {
  getSanctionDays,
  MAX_SANCTION_MESSAGE_LENGTH,
  MAX_SANCTION_NOTE_LENGTH,
  sanctionAreas,
  sanctionDurations,
  sanctionLevels,
  sanctionReasons,
  type SanctionForm,
  type SanctionLevel,
} from '~/utils/sanction';

const props = defineProps<{ user: { id: string; name: string } }>();
const emit = defineEmits<{ saved: [] }>();

const isOpen = defineModel<boolean>('open', { default: false });

const { $api } = useNuxtApp();
const toast = useToast();

const levelItems = Object.entries(sanctionLevels).map(([value, { label, hint }]) => ({ value: value as SanctionLevel, label, description: hint }));
const areaItems = Object.entries(sanctionAreas).map(([value, label]) => ({ value, label }));
const reasonItems = Object.entries(sanctionReasons).map(([value, { label, hint }]) => ({ value, label, description: hint }));

const getEmptyForm = (): SanctionForm => ({ level: 'warning', areas: [], reason: undefined, duration: '7', message: '', note: '' });

const form = ref(getEmptyForm());
const isSaving = ref(false);

const isRestriction = computed(() => form.value.level === 'restriction');
const isMessageRequired = computed(() => form.value.reason === 'other');

const isComplete = computed(() => {
  const { areas, reason, message } = form.value;
  if (isRestriction.value && !areas.length) return false;

  return !!reason && (!isMessageRequired.value || !!message.trim());
});

const successTexts: Record<SanctionLevel, string> = { warning: 'was warned', restriction: 'was restricted', suspension: 'was suspended' };

watch(isOpen, () => {
  if (isOpen.value) form.value = getEmptyForm();
});

const save = async () => {
  const { level, areas, reason, duration, message, note } = form.value;
  isSaving.value = true;

  try {
    await $api(`/user/${props.user.id}/sanction`, { method: 'POST', body: { level, areas, reason, days: getSanctionDays(duration), message, note } });
    toast.add({ title: `${props.user.name} ${successTexts[level]}`, icon: 'fas:check', color: 'success' });
    isOpen.value = false;
    emit('saved');
  } catch (err: any) {
    toast.add({ title: 'Could not save the sanction', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  isSaving.value = false;
};
</script>
<template>
  <AppConfirmModal
    v-model:open="isOpen"
    :title="`Sanction ${user.name}`"
    description="Existing uploads and comments remain online. Other visitors do not see the sanction."
    :confirm-label="sanctionLevels[form.level].action"
    :loading="isSaving"
    :disabled="!isComplete"
    @confirm="save"
  >
    <div class="flex flex-col gap-6">
      <URadioGroup v-model="form.level" :items="levelItems" legend="Type" size="lg" />

      <UCheckboxGroup v-if="isRestriction" v-model="form.areas" :items="areaItems" legend="Restricted areas" size="lg" />

      <URadioGroup v-model="form.reason" :items="reasonItems" legend="Reason" size="lg" />

      <UFormField v-if="form.level !== 'warning'" label="Duration">
        <USelect v-model="form.duration" :items="sanctionDurations" size="lg" class="w-full" :ui="{ content: 'z-502' }" />
      </UFormField>

      <UFormField label="Message to the user" :required="isMessageRequired" :hint="`${form.message.length} / ${MAX_SANCTION_MESSAGE_LENGTH}`" help="Shown to the user together with the reason.">
        <UTextarea v-model="form.message" :maxlength="MAX_SANCTION_MESSAGE_LENGTH" :rows="2" autoresize size="lg" class="w-full" />
      </UFormField>

      <UFormField label="Note" :hint="`${form.note.length} / ${MAX_SANCTION_NOTE_LENGTH}`" help="Optional, only visible to administrators.">
        <UTextarea v-model="form.note" :maxlength="MAX_SANCTION_NOTE_LENGTH" :rows="2" autoresize size="lg" class="w-full" />
      </UFormField>
    </div>
  </AppConfirmModal>
</template>
