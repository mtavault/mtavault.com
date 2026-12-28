<script lang="ts" setup>
import { awardIcons, awardIntervals, type AdminAward, type AwardInterval } from '~/utils/award';

/** A select can't have an empty value */
const ANY_MAP = 'any';

const props = defineProps<{
  /** Missing for a new one */
  award?: AdminAward;
  awards: AdminAward[];
}>();
const emit = defineEmits<{ saved: [] }>();
const isOpen = defineModel<boolean>('open', { required: true });

const { $api } = useNuxtApp();
const toast = useToast();

const getState = (award?: AdminAward) => ({
  name: award?.name ?? '',
  description: award?.description ?? '',
  icon: award ? award.icon : awardIcons[0]!,
  color: award?.color ?? null,
  interval: award?.interval ?? ('month' as AwardInterval),
  sourceId: award?.sourceId ?? ANY_MAP,
});

const state = ref(getState());
const isSaving = ref(false);

watch(isOpen, () => {
  if (isOpen.value) state.value = getState(props.award);
});

const preview = computed(() => ({ ...state.value, name: state.value.name.trim() || 'New award' }));

const sources = computed(() => [
  { value: ANY_MAP, label: 'Any map' },
  ...props.awards.filter((award) => award.interval === 'month' && award.id !== props.award?.id).map(({ id, name }) => ({ value: id, label: `Winners of ${name}` })),
]);

/** Its winners, and the awards that pick from them, would not fit anymore */
const isLocked = computed(() => {
  const { award } = props;

  return !!award && (award.hasPlaces || props.awards.some((entry) => entry.sourceId === award.id));
});

const save = async () => {
  const { award } = props;
  const { interval, sourceId, ...look } = state.value;
  const source = interval === 'year' && sourceId !== ANY_MAP ? sourceId : null;

  isSaving.value = true;

  try {
    await $api(award ? `/award/${award.id}` : '/award', { method: award ? 'PATCH' : 'POST', body: { ...look, interval, sourceId: source } });
    toast.add({ title: `${look.name.trim()} was ${award ? 'saved' : 'created'}`, icon: 'fas:check', color: 'success' });
    isOpen.value = false;
    emit('saved');
  } catch (err: any) {
    toast.add({ title: 'Could not save the award', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  isSaving.value = false;
};
</script>
<template>
  <UModal v-model:open="isOpen" :title="award ? 'Edit Award' : 'New Award'" :dismissible="!isSaving" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
    <template #body>
      <form id="award-form" class="flex flex-col gap-5" @submit.prevent="save">
        <div class="flex"><AwardBadge :award="preview" /></div>

        <UFormField label="Name" required>
          <UInput v-model="state.name" required maxlength="40" placeholder="Map of the Month" size="lg" class="w-full" />
        </UFormField>

        <UFormField label="Description" hint="Shown on its page">
          <UTextarea v-model="state.description" :maxlength="300" :rows="2" size="lg" class="w-full" />
        </UFormField>

        <UFormField label="Given" :help="isLocked ? 'Can only be changed while it has no winners and no other award picks from it.' : undefined">
          <URadioGroup v-model="state.interval" :items="awardIntervals" :disabled="isLocked" />
        </UFormField>

        <UFormField v-if="state.interval === 'year'" label="Who can win">
          <USelect v-model="state.sourceId" :items="sources" :disabled="isLocked" size="lg" class="w-full" :ui="{ content: 'z-502' }" />
        </UFormField>

        <UFormField label="Color">
          <PageAdminColorInput v-model="state.color" />
        </UFormField>

        <PageAdminIconPicker v-model="state.icon" :icons="awardIcons" />
      </form>
    </template>
    <template #footer>
      <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isSaving" @click="isOpen = false" />
      <UButton type="submit" form="award-form" :label="award ? 'Save' : 'Create award'" variant="solid" :loading="isSaving" />
    </template>
  </UModal>
</template>
