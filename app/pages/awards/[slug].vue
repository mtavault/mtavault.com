<script lang="ts" setup>
import { formatWinCount, getMonthName, getPeriodYear, getPodiums, isWinner, type AwardDetails, type AwardFinal } from '~/utils/award';
import { getThumbnailPath } from '~/utils/thumbnail';
import type { Voting } from '~/utils/voting';

definePageMeta({ key: (route) => route.path });

const { $api } = useNuxtApp();
const route = useRoute();
const img = useImage();

const slug = String(route.params.slug);
const [{ data: award, error }, { data: voting }] = await Promise.all([
  useAsyncData(`award-${slug}`, () => $api<AwardDetails>(`/award/${encodeURIComponent(slug)}`)),
  // The answer is empty without an open vote
  useAsyncData(`voting-${slug}`, async () => (await $api<Voting | undefined>(`/voting/award/${encodeURIComponent(slug)}`)) || null),
]);

if (error.value || !award.value) {
  const status = error.value?.statusCode ?? 404;

  throw createError({ statusCode: status, statusMessage: status === 404 ? 'Award not found' : 'Could not load this award', fatal: true });
}

const { id, name, description, icon, color, interval, canManage, source, winners, users, finals } = award.value;

const winCount = winners.filter(isWinner).length + users.length;

const isInYear = (year: string) => (winner: { period: string | null }) => getPeriodYear(winner.period) === year;

/** The year is already above the cards */
const getMonth = (period: string | null) => {
  const month = period?.split('-')[1];

  return month && getMonthName(Number(month));
};

/** Monthly winners that also won the year, by the id of the map */
const getFinals = (year: string): Record<string, AwardFinal> =>
  Object.fromEntries(finals.flatMap(({ winners: finalWinners, ...final }) => finalWinners.filter((winner) => isWinner(winner) && winner.period === year).map(({ resource }) => [resource.id, final])));

/** The best of a year only have big cards. In a tie, the first one has the other places. */
const getYearlyCards = (podiums: ReturnType<typeof getPodiums>, year: string) =>
  podiums.flatMap(({ winners: firsts, runnersUp }) =>
    (firsts.length ? firsts : [undefined]).map((first, index) => ({ label: `${name} ${year}`, color, resource: first?.resource, runnersUp: index ? [] : runnersUp })),
  );

/** The latest month of a year is the big one. A tie looks better in the small card. */
const splitLatest = (podiums: ReturnType<typeof getPodiums>, yearFinals: Record<string, AwardFinal>) => {
  const [latest, ...others] = podiums;
  if (!latest?.period || latest.winners.length !== 1) return { bigCards: [], podiums };

  const { resource } = latest.winners[0]!;

  return { bigCards: [{ label: getMonth(latest.period) || latest.period, color, resource, runnersUp: latest.runnersUp, final: yearFinals[resource.id] }], podiums: others };
};

/** The latest one first. An award without periods has a single one without a name. */
const years = [...new Set(winners.map((winner) => getPeriodYear(winner.period)))]
  .sort()
  .reverse()
  .map((year) => {
    const podiums = getPodiums(winners.filter(isInYear(year)));
    if (interval === 'year') return { year, finals: {}, bigCards: getYearlyCards(podiums, year), podiums: [] };

    const yearFinals = getFinals(year);

    return { year, finals: yearFinals, ...splitLatest(podiums, yearFinals) };
  });

/** Every month has several maps, so a monthly award only shows one year at a time */
const hasYearSwitch = interval === 'month' && years.length > 1;
const shownYears = computed(() => (hasYearSwitch ? [years.find((entry) => entry.year === route.query.year) ?? years[0]!] : years));

// The latest one has the address without a year
const yearLinks = years.map(({ year }, index) => ({ year, to: { path: route.path, query: index ? { year } : {} } }));

/** The latest of the shown winners colors the page */
const getCover = (placed: typeof winners) => placed.filter(isWinner).at(-1)?.resource;
const shownCover = computed(() => getCover(hasYearSwitch ? winners.filter(isInYear(shownYears.value[0]!.year)) : winners) ?? voting.value?.candidates[0]);

// Shared links always have the latest one
const cover = getCover(winners);

useSeoMeta({
  title: name,
  ogTitle: name,
  description: description ?? undefined,
  ogDescription: description ?? undefined,
  ogImage: cover && img(getThumbnailPath(cover), {}, { provider: 'cdn' }),
  robots: winners.length || users.length || voting.value ? undefined : 'noindex',
});
</script>
<template>
  <AppBackdrop :resource="shownCover" />
  <UContainer>
    <div class="flex flex-col gap-10 py-8">
      <header class="flex flex-col gap-3" :style="{ '--award-color': color || 'var(--ui-primary)' }">
        <div class="flex flex-wrap items-center gap-2 text-sm font-medium text-toned">
          <UIcon name="fas:award" class="size-4 text-primary" />
          Award
          <UButton v-if="canManage" :to="`/admin/awards/${id}`" label="Winners" icon="fas:pen" color="neutral" size="sm" class="ml-auto" />
        </div>

        <h1 class="flex items-center gap-4 text-3xl! font-bold wrap-anywhere text-highlighted sm:text-4xl!">
          <UIcon v-if="icon" :name="icon" class="size-9 shrink-0 text-(--award-color)" />
          {{ name }}
        </h1>
        <p v-if="description" class="max-w-3xl text-lg text-toned">{{ description }}</p>

        <p v-if="winCount || source" class="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span class="tabular-nums">{{ formatWinCount(winCount) }}</span>
          <template v-if="source">
            <span aria-hidden="true">•</span>
            <span>
              See also
              <NuxtLink :to="`/awards/${source.slug}`" class="font-medium text-toned hover:text-highlighted hover:underline">{{ source.name }}</NuxtLink>
            </span>
          </template>
        </p>
      </header>

      <AwardVoting v-if="voting" :voting="voting" :award="{ name, icon, color }" :interval="interval" />

      <section v-for="entry in shownYears" :key="entry.year" class="flex flex-col gap-4" :aria-label="entry.year || 'Winners'">
        <nav v-if="hasYearSwitch" class="flex flex-wrap gap-1" aria-label="Year">
          <UButton
            v-for="{ year, to } in yearLinks"
            :key="year"
            :to="to"
            :label="year"
            size="lg"
            color="neutral"
            :variant="year === entry.year ? 'soft' : 'ghost'"
            :aria-current="year === entry.year ? 'true' : undefined"
            class="tabular-nums"
          />
        </nav>
        <h2 v-else-if="entry.year" class="text-2xl! font-bold text-highlighted tabular-nums">{{ entry.year }}</h2>

        <AwardWinnerCard v-for="card in entry.bigCards" :key="card.label + card.resource?.id" v-bind="card" />

        <ul v-if="entry.podiums.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <li v-for="{ period, winners: firsts, runnersUp } in entry.podiums" :key="`${period}-${firsts[0]?.resource.id}`" class="min-w-0">
            <AwardPeriodCard :winners="firsts" :runners-up="runnersUp" :label="getMonth(period)" :color="color" :finals="entry.finals" />
          </li>
        </ul>
      </section>

      <ul v-if="users.length" class="flex flex-wrap gap-2" aria-label="Winners">
        <li v-for="user in users" :key="user.userId" class="flex min-w-0"><ResourceAuthor :author="user" large /></li>
      </ul>

      <UEmpty v-if="!winners.length && !users.length && !voting" :icon="icon ?? 'fas:award'" title="No winners yet" description="The first one is still to be crowned." />
    </div>
  </UContainer>
</template>
