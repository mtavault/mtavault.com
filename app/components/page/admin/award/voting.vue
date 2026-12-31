<script lang="ts" setup>
import { formatDay, formatPeriod } from '~/utils/award';
import { formatTimeLeft, formatVoteCount, formatVoterCount, type VotingStatus } from '~/utils/voting';

const props = defineProps<{ awardId: string }>();
const emit = defineEmits<{ ended: [] }>();

const { $api } = useNuxtApp();
const toast = useToast();

const { data: status, error, refresh } = await useAsyncData(`admin-voting-${props.awardId}`, () => $api<VotingStatus>(`/voting/manage/${props.awardId}`));

const isSaving = ref(false);
const isConfirmOpen = ref(false);
const isPostConfirmOpen = ref(false);

const latest = computed(() => status.value?.latest);
const next = computed(() => status.value?.next);
const canPostWinners = computed(() => !!latest.value && !latest.value.isOpen && latest.value.hasChannel && !latest.value.isResultPosted);

const change = async (path: string, success: string, failure: string) => {
  isSaving.value = true;

  try {
    await $api(path, { method: 'POST' });
    toast.add({ title: success, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: failure, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isSaving.value = false;
};

const start = () => change(`/voting/manage/${props.awardId}/start`, 'The vote is open', 'Could not start the vote');

const end = async () => {
  await change(`/voting/${latest.value?.id}/end`, 'The votes were counted', 'Could not end the vote');

  isConfirmOpen.value = false;
  emit('ended');
};

const postWinners = async () => {
  await change(`/discord/votings/${latest.value?.id}/result`, 'The winners were posted on Discord', 'Could not post the winners');

  isPostConfirmOpen.value = false;
};
</script>
<template>
  <UPageCard icon="fas:check-to-slot" title="Community Vote" :ui="{ container: 'min-w-0' }">
    <AppLoadError v-if="error" title="Could not load the vote" @retry="refresh()" />

    <div v-else-if="status" class="flex flex-col gap-4">
      <p v-if="!status.votingDays" class="text-sm text-muted">Disabled. Edit the award to let the community select the winners.</p>
      <p v-else class="text-sm text-muted">
        Opens automatically{{ status.votingStart ? ` on ${formatDay(status.votingStart)}` : '' }} for {{ status.votingDays }} {{ status.votingDays === 1 ? 'day' : 'days' }}. The top three places are
        added to the winners afterwards.
      </p>

      <div v-if="status.votingDays && !latest?.isOpen && next" class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <UButton v-if="!next.obstacle" :label="`Start vote for ${formatPeriod(next.period)}`" icon="fas:play" variant="solid" :loading="isSaving" @click="start" />
        <p v-else class="text-sm text-muted">No vote for {{ formatPeriod(next.period) }} can be started: {{ next.obstacle }}.</p>
      </div>

      <section v-if="latest" class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div>
            <h3 class="text-sm! font-semibold text-toned">{{ formatPeriod(latest.period) }}</h3>
            <p class="text-xs text-muted tabular-nums">{{ latest.isOpen ? formatTimeLeft(latest.closesAt) : 'Ended' }} • {{ formatVoterCount(latest.voterCount) }}</p>
          </div>
          <UButton v-if="canPostWinners" label="Post winners" icon="fab:discord" variant="solid" size="sm" :disabled="isSaving" @click="isPostConfirmOpen = true" />
          <p v-else-if="latest.isResultPosted" class="flex items-center gap-1.5 text-xs text-muted"><UIcon name="fas:check" class="size-3 text-success" /> Winners posted on Discord</p>
          <UButton v-if="latest.isOpen" label="End now" icon="fas:stop" color="error" size="sm" :disabled="isSaving" @click="isConfirmOpen = true" />
        </div>

        <p v-if="latest.isOpen" class="text-xs text-muted">These numbers are not public until the vote has ended.</p>

        <ul class="flex max-h-96 flex-col divide-y divide-default overflow-y-auto">
          <li v-for="{ resource, votes } in latest.standings" :key="resource.id" class="py-2 pr-2">
            <PageAdminUploadRow :upload="resource">
              <span class="shrink-0 text-sm tabular-nums" :class="votes ? 'font-semibold text-highlighted' : 'text-muted'">{{ formatVoteCount(votes) }}</span>
            </PageAdminUploadRow>
          </li>
        </ul>
      </section>
    </div>

    <AppConfirmModal v-model:open="isConfirmOpen" title="End this vote now?" confirm-label="End vote" :loading="isSaving" @confirm="end">
      <p class="text-sm text-toned">The votes will be counted immediately and the winners will be published. This action cannot be undone.</p>
    </AppConfirmModal>

    <AppConfirmModal v-model:open="isPostConfirmOpen" title="Post the winners on Discord?" confirm-label="Post winners" confirm-color="primary" :loading="isSaving" @confirm="postWinners">
      <p class="text-sm text-toned">This mentions everyone in the channel. Please verify the winners below first, as later changes do not update the post.</p>
    </AppConfirmModal>
  </UPageCard>
</template>
