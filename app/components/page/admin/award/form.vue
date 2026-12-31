<script lang="ts" setup>
import { awardStats, fillGoal, getAwardStat, removeGoal, type AwardTarget } from '~/utils/automatic-award';
import { awardIcons, awardIntervals, type AdminAward, type AwardInterval } from '~/utils/award';

/** A select can't have an empty value */
const ANY_MAP = 'any';

const MAX_VOTING_DAYS = 14;
const DEFAULT_VOTING_DAYS = 7;
const DEFAULT_VOTING_START = '01-15';

const props = defineProps<{
  /** Missing for a new one */
  award?: AdminAward;
  awards: AdminAward[];
}>();
const emit = defineEmits<{ saved: [] }>();
const isOpen = defineModel<boolean>('open', { required: true });

const { $api } = useNuxtApp();
const toast = useToast();

const kinds = [
  { value: 'manual', label: 'Manual', description: 'Winners are selected by administrators or the community' },
  { value: 'automatic', label: 'Automatic', description: 'For reaching a goal, such as 100 downloads' },
];

const targets: { value: AwardTarget; label: string; description: string }[] = [
  { value: 'map', label: 'Maps', description: 'Also shown on the profiles of their authors' },
  { value: 'user', label: 'Users', description: 'Shown on their profile, such as Community Helper' },
];

const getState = (award?: AdminAward) => ({
  kind: award?.rule ? 'automatic' : 'manual',
  stat: award?.rule?.stat ?? awardStats[0]!.value,
  goals: award?.rule?.goals.map(String) ?? ['100'],
  name: award?.name ?? '',
  description: award?.description ?? '',
  icon: award ? award.icon : awardIcons[0]!,
  color: award?.color ?? null,
  interval: award?.interval ?? ('month' as AwardInterval),
  sourceId: award?.sourceId ?? ANY_MAP,
  target: award?.target ?? ('map' as AwardTarget),
  hasVoting: !!award?.votingDays,
  votingDays: award?.votingDays ?? DEFAULT_VOTING_DAYS,
  hasVotingStart: !!award?.votingStart,
  votingStart: award?.votingStart ?? DEFAULT_VOTING_START,
  discordChannelId: award?.discordChannelId ?? null,
});

const state = ref(getState());
const isSaving = ref(false);

watch(isOpen, () => {
  if (isOpen.value) state.value = getState(props.award);
});

const isAutomatic = computed(() => state.value.kind === 'automatic');

const statGroups = [
  [{ type: 'label' as const, label: 'For maps' }, ...awardStats.filter((stat) => stat.target === 'map')],
  [{ type: 'label' as const, label: 'For users' }, ...awardStats.filter((stat) => stat.target === 'user')],
];

/** The highest possible goal, everything that can grow has none */
const maxGoal = computed(() => getAwardStat(state.value.stat)?.max);

const setStat = (stat: string) => {
  const max = getAwardStat(stat)?.max;

  state.value.stat = stat;
  if (max) state.value.goals = [String(max)];
};

const goals = computed(() => state.value.goals.map(Number));

const preview = computed(() => {
  const name = state.value.name.trim() || 'New award';

  return { ...state.value, name: isAutomatic.value ? fillGoal(name, goals.value[0] || 1) : name };
});

const sources = computed(() => [
  { value: ANY_MAP, label: 'Any map' },
  ...props.awards.filter((award) => award.interval === 'month' && award.id !== props.award?.id).map(({ id, name }) => ({ value: id, label: `Winners of ${name}` })),
]);

/** Its winners, and the awards that pick from them, would not fit anymore */
const isLocked = computed(() => {
  const { award } = props;

  return !!award && (award.hasWinners || props.awards.some((entry) => entry.sourceId === award.id));
});

/** There are too many maps in a year to vote on all of them */
const canVote = computed(() => !isAutomatic.value && (state.value.interval === 'month' || (state.value.interval === 'year' && state.value.sourceId !== ANY_MAP)));

const save = async () => {
  const { award } = props;
  const { kind, stat, goals: _goals, interval, sourceId, target, hasVoting, votingDays, hasVotingStart, votingStart, discordChannelId, ...look } = state.value;
  const source = interval === 'year' && sourceId !== ANY_MAP ? sourceId : null;

  const start = interval === 'year' && hasVotingStart ? votingStart : null;
  const voting = canVote.value && hasVoting ? { votingDays, votingStart: start, discordChannelId } : { votingDays: null, votingStart: null, discordChannelId: null };
  // Only maps can win a month or year
  const manualRules = { interval, sourceId: source, target: interval === 'once' ? target : 'map', ...voting };
  const rules = kind === 'automatic' ? { rule: { stat, goals: goals.value } } : manualRules;

  isSaving.value = true;

  try {
    await $api(award ? `/award/${award.id}` : '/award', { method: award ? 'PATCH' : 'POST', body: { ...look, ...rules } });
    toast.add({ title: `${removeGoal(look.name)} was ${award ? 'saved' : 'created'}`, icon: 'fas:check', color: 'success' });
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

        <UFormField label="Given" :help="award ? 'Can\'t be changed anymore. Create a new award instead.' : undefined">
          <URadioGroup v-model="state.kind" :items="kinds" :disabled="!!award" />
        </UFormField>

        <UFormField label="Name" required :help="isAutomatic ? 'Write {goal} where the reached number should be, like {goal} Downloads. This also works in the description.' : undefined">
          <UInput v-model="state.name" required maxlength="40" :placeholder="isAutomatic ? '{goal} Downloads' : 'Map of the Month'" size="lg" class="w-full" />
        </UFormField>

        <UFormField label="Description" :hint="isAutomatic ? 'Shown when a badge is opened' : 'Shown on its page'">
          <UTextarea v-model="state.description" :maxlength="300" :rows="2" size="lg" class="w-full" />
        </UFormField>

        <template v-if="isAutomatic">
          <UFormField label="What counts">
            <USelect :model-value="state.stat" :items="statGroups" :disabled="!!award" size="lg" class="w-full" :ui="{ content: 'z-502' }" @update:model-value="setStat" />
          </UFormField>

          <!-- There is nothing to choose with a single possible one -->
          <UFormField
            v-if="maxGoal !== 1"
            label="Goals"
            required
            :hint="maxGoal ? `Up to ${maxGoal}` : 'Press Enter after each number'"
            :help="award ? 'If you remove a goal, everyone who reached it loses it.' : 'Everyone who already reached a goal gets the award right away.'"
          >
            <UInputTags v-model="state.goals" add-on-blur inputmode="numeric" placeholder="Add a number..." size="lg" class="w-full" />
          </UFormField>
        </template>

        <UFormField v-else label="How often" :help="isLocked ? 'Can only be changed while it has no winners and no other award picks from it.' : undefined">
          <URadioGroup v-model="state.interval" :items="awardIntervals" :disabled="isLocked" />
        </UFormField>

        <UFormField
          v-if="!isAutomatic && state.interval === 'year'"
          label="Maps to choose from"
          help="The community can only vote on the winners of a monthly award. You can still add any map as a winner yourself."
        >
          <USelect v-model="state.sourceId" :items="sources" :disabled="isLocked" size="lg" class="w-full" :ui="{ content: 'z-502' }" />
        </UFormField>

        <template v-if="canVote">
          <USwitch v-model="state.hasVoting" label="Let the community vote" :description="`Opens automatically after every ${state.interval}. The top three places win.`" />

          <UFormField v-if="state.hasVoting" label="Days to vote" :hint="`Up to ${MAX_VOTING_DAYS}`" help="Changes take effect from the next vote.">
            <UInputNumber v-model="state.votingDays" :min="1" :max="MAX_VOTING_DAYS" size="lg" class="w-36" />
          </UFormField>

          <template v-if="state.hasVoting && state.interval === 'year'">
            <USwitch v-model="state.hasVotingStart" label="Open the vote on a specific day" description="Otherwise, it opens as soon as the vote on December has ended." />

            <UFormField v-if="state.hasVotingStart" label="Opening day" help="In the following year. If the vote on December is still running on this day, the vote opens after it has ended.">
              <PageAdminAwardDaySelect v-model="state.votingStart" />
            </UFormField>
          </template>

          <PageAdminChannelSelect
            v-if="state.hasVoting"
            v-model="state.discordChannelId"
            none-label="Only on the website"
            hint="The bot mentions everyone in this channel when a vote opens and when the winners are posted."
          />
        </template>

        <UFormField v-if="!isAutomatic && state.interval === 'once'" label="Who can win">
          <URadioGroup v-model="state.target" :items="targets" :disabled="isLocked" />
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
