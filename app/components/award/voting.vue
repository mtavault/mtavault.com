<script lang="ts" setup>
import { useDiscordLogin } from '~/composables/useDiscordLogin';
import { useUserSession } from '~/composables/useUserSession';
import { formatPeriod, isBrightColor, type AwardInterval, type AwardLook } from '~/utils/award';
import { formatTimeLeft, formatVoterCount, type Voting } from '~/utils/voting';

const props = defineProps<{ voting: Voting; award: AwardLook; interval: AwardInterval }>();

const { $api } = useNuxtApp();
const { loggedIn } = useUserSession();
const login = useDiscordLogin();
const toast = useToast();

const picks = ref(props.voting.picks);
const savingId = ref<string>();

const period = computed(() => formatPeriod(props.voting.period));
const votesLeft = computed(() => props.voting.maxVotes - picks.value.length);

const isBright = computed(() => isBrightColor(props.award.color));

/** One for every vote, empty until it is used */
const slots = computed(() => Array.from({ length: props.voting.maxVotes }, (_, index) => props.voting.candidates.find(({ id }) => id === picks.value[index])));

const status = computed(() => {
  if (!loggedIn.value) return `You have ${props.voting.maxVotes} votes`;

  if (!votesLeft.value) return 'All votes used';

  return `${votesLeft.value} ${votesLeft.value === 1 ? 'vote' : 'votes'} left`;
});

const text = computed(() => {
  const maps = props.interval === 'year' ? `winners of the months of ${period.value}` : `maps released in ${period.value}`;

  const place = props.voting.isOnDiscord ? ', here or on our Discord server' : '';

  return `Select up to ${props.voting.maxVotes} of the ${maps}. You can change your votes until the end${place}.`;
});

const isPicked = (id: string) => picks.value.includes(id);

const toggle = async (id: string, name: string) => {
  if (!loggedIn.value) return login();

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
  <section class="flex flex-col gap-5" aria-labelledby="voting-title" :style="{ '--award-color': award.color || 'var(--ui-primary)' }">
    <div class="flex flex-col gap-5 rounded-lg bg-(--award-color)/12 p-4 ring ring-(--award-color)/35 ring-inset sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
      <div class="flex min-w-0 flex-col gap-2">
        <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-toned tabular-nums">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-(--award-color) px-2.5 py-0.5 text-xs font-bold" :class="isBright ? 'text-black' : 'text-white'">
            <UIcon name="fas:clock" class="size-3" />
            <time :datetime="voting.closesAt">{{ formatTimeLeft(voting.closesAt) }}</time>
          </span>
          <span v-if="voting.voterCount">{{ formatVoterCount(voting.voterCount) }} so far</span>
        </p>
        <h2 id="voting-title" class="text-2xl! leading-tight font-bold text-highlighted sm:text-3xl!">Vote for {{ period }}</h2>
        <p class="max-w-xl text-pretty text-toned">{{ text }}</p>
      </div>

      <div class="flex shrink-0 flex-col gap-2.5 lg:w-84">
        <p class="text-sm font-semibold text-highlighted" aria-live="polite">{{ status }}</p>
        <ul class="grid grid-cols-3 gap-2" aria-label="Your votes">
          <li
            v-for="(map, index) in slots"
            :key="index"
            class="flex aspect-video items-center justify-center overflow-hidden rounded-lg"
            :class="map ? 'ring-2 ring-(--award-color)' : 'border border-dashed border-(--award-color)/50 text-toned'"
            :title="map?.name"
          >
            <ResourceThumbnail v-if="map" :resource="map" width="240" :alt="map.name" class="size-full object-cover" />
            <span v-else class="text-sm font-semibold tabular-nums">{{ index + 1 }}</span>
          </li>
        </ul>
        <UButton v-if="!loggedIn" label="Log in to vote" icon="fab:discord" variant="solid" size="lg" block @click="login" />
      </div>
    </div>

    <ul class="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
      <li v-for="resource in voting.candidates" :key="resource.id" class="min-w-0">
        <AwardVoteCard
          :resource="resource"
          :is-picked="isPicked(resource.id)"
          :disabled="loggedIn && !isPicked(resource.id) && !votesLeft"
          :loading="savingId === resource.id"
          :is-bright="isBright"
          @toggle="toggle(resource.id, resource.name)"
        />
      </li>
    </ul>
  </section>
</template>
