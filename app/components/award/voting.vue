<script lang="ts" setup>
import { useDiscordLogin } from '~/composables/useDiscordLogin';
import { useUserSession } from '~/composables/useUserSession';
import { formatPeriod, type AwardInterval } from '~/utils/award';
import { formatTimeLeft, formatVoterCount, type Voting } from '~/utils/voting';

const props = defineProps<{ voting: Voting; interval: AwardInterval }>();

const { $api } = useNuxtApp();
const { loggedIn } = useUserSession();
const login = useDiscordLogin();
const toast = useToast();

const picks = ref(props.voting.picks);
const savingId = ref<string>();

const period = computed(() => formatPeriod(props.voting.period));
const votesLeft = computed(() => props.voting.maxVotes - picks.value.length);

const text = computed(() => {
  const maps = props.interval === 'year' ? `winners of the months of ${period.value}` : `maps released in ${period.value}`;

  const place = props.voting.isOnDiscord ? ', here or on our Discord server' : '';

  return `Pick up to ${props.voting.maxVotes} of the ${maps}. You can change your votes until the end${place}.`;
});

const isPicked = (id: string) => picks.value.includes(id);

const toggle = async (id: string, name: string) => {
  if (savingId.value) return;

  const hadVote = isPicked(id);
  savingId.value = id;

  try {
    // The answer also has the votes from other places, like another tab
    const answer = await $api<{ picks: string[] }>(`/voting/${props.voting.id}/vote/${id}`, { method: hadVote ? 'DELETE' : 'PUT' });
    picks.value = answer.picks;
  } catch (err: any) {
    toast.add({
      title: hadVote ? `Could not take back your vote for ${name}` : `Could not vote for ${name}`,
      description: err?.data?.message ?? 'Please try again.',
      icon: 'fas:triangle-exclamation',
      color: 'error',
    });
  } finally {
    savingId.value = undefined;
  }
};
</script>
<template>
  <section class="flex flex-col gap-5" aria-labelledby="voting-title">
    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div class="flex min-w-0 flex-col gap-1.5">
        <h2 id="voting-title" class="text-2xl! font-bold text-highlighted">Vote for {{ period }}</h2>
        <p class="max-w-2xl text-pretty text-toned">{{ text }}</p>
        <p class="flex flex-wrap items-center gap-2 text-sm text-muted tabular-nums">
          <time :datetime="voting.closesAt" class="font-medium text-toned">{{ formatTimeLeft(voting.closesAt) }}</time>
          <template v-if="voting.voterCount">
            <span aria-hidden="true">•</span>
            <span>{{ formatVoterCount(voting.voterCount) }} so far</span>
          </template>
        </p>
      </div>

      <UButton v-if="!loggedIn" label="Log in to vote" icon="fab:discord" variant="solid" size="lg" @click="login" />
      <p v-else class="flex items-center gap-2.5 text-sm font-medium text-toned" aria-live="polite">
        <span class="flex gap-1" aria-hidden="true">
          <span v-for="vote in voting.maxVotes" :key="vote" class="size-2.5 rounded-full transition-colors" :class="vote <= votesLeft ? 'bg-primary' : 'bg-accented'" />
        </span>
        {{ votesLeft ? `${votesLeft} ${votesLeft === 1 ? 'vote' : 'votes'} left` : 'All votes used' }}
      </p>
    </div>

    <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="resource in voting.candidates" :key="resource.id" class="min-w-0">
        <AwardVoteCard
          :resource="resource"
          :is-picked="isPicked(resource.id)"
          :readonly="!loggedIn"
          :disabled="!isPicked(resource.id) && !votesLeft"
          :loading="savingId === resource.id"
          @toggle="toggle(resource.id, resource.name)"
        />
      </li>
    </ul>
  </section>
</template>
