<script lang="ts" setup>
import { formatPeriod, getPeriodYear, isWinner, placeColors, placeLabels, type AwardedUser, type EditableAward } from '~/utils/award';
import type { UploadSummary } from '~/utils/resource';

definePageMeta({ layout: 'admin', middleware: 'admin', key: (route) => route.path });

const { $api } = useNuxtApp();
const route = useRoute();
const toast = useToast();

const id = String(route.params.id);
const { data: award, error, refresh } = await useAsyncData(`admin-award-${id}`, () => $api<EditableAward>(`/award/manage/${id}`));

if (error.value || !award.value) {
  const status = error.value?.statusCode ?? 500;

  throw createError({ statusCode: status, statusMessage: status === 404 ? 'Award not found' : 'Could not load this award', fatal: true });
}

const { name, slug, interval, target } = award.value;
useSeoMeta({ title: name, robots: 'noindex' });

const period = ref<string | null>(null);
const place = ref(1);
const places = Object.entries(placeLabels).map(([value, label]) => ({ value: Number(value), label: `${label} place` }));
const savingId = ref<string>();

const wins = computed(() => award.value?.wins ?? []);

/** The latest period first */
const groups = computed(() => {
  const periods = [...new Set(wins.value.map((win) => win.period))].reverse();

  return periods.map((entry) => ({ period: entry, wins: wins.value.filter((win) => win.period === entry) }));
});

/** A map can win several months, but is only listed once */
const candidates = computed(() => {
  const inYear = award.value?.candidates?.filter((win) => getPeriodYear(win.period) === period.value);

  return inYear && [...new Map(inYear.map((win) => [win.resource.id, win])).values()];
});

/** With any place, a map can't have two of them */
const isPlaced = (upload: UploadSummary) => wins.value.some((win) => win.period === period.value && win.resource.id === upload.id);

const hasUser = ({ userId }: AwardedUser) => award.value?.users.some((user) => user.userId === userId) ?? false;

const hasWinners = computed(() => wins.value.length > 0 || !!award.value?.users.length);

const change = async (savedId: string, request: () => Promise<unknown>, success: string, failure: string) => {
  savingId.value = savedId;

  try {
    await request();
    toast.add({ title: success, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: failure, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  savingId.value = undefined;
};

/** Like "Overture is 2nd in Map of the Month March 2026" */
const getAddedText = (upload: UploadSummary) => {
  if (!period.value) return `${upload.name} got ${name}`;

  const rank = place.value === 1 ? '' : `${placeLabels[place.value]} in `;

  return `${upload.name} is ${rank}${name} ${formatPeriod(period.value)}`;
};

const add = (upload: UploadSummary) =>
  change(
    upload.id,
    () => $api(`/award/${id}/win`, { method: 'POST', body: { resourceId: upload.id, period: period.value, place: place.value } }),
    getAddedText(upload),
    `Could not add ${upload.name}`,
  );

const addUser = (user: AwardedUser) => change(user.userId, () => $api(`/award/${id}/win`, { method: 'POST', body: { userId: user.userId } }), `${user.name} got ${name}`, `Could not add ${user.name}`);

const remove = (winId: string, winner: string) => change(winId, () => $api(`/award/${id}/win/${winId}`, { method: 'DELETE' }), `${winner} was removed`, `Could not remove ${winner}`);
</script>
<template>
  <AppDashboardPanel :title="name">
    <template #actions>
      <UButton :to="`/awards/${slug}`" icon="fas:arrow-up-right-from-square" color="neutral" variant="ghost" aria-label="View page">
        <span class="max-sm:hidden">View page</span>
      </UButton>
    </template>

    <UPageCard icon="fas:plus" title="Add a Winner" :ui="{ container: 'min-w-0' }">
      <div class="flex flex-col gap-4">
        <p class="text-sm text-muted">Changes are online right away.<template v-if="interval !== 'once'"> In a tie, give several maps the same place.</template></p>

        <div v-if="interval !== 'once'" class="flex flex-wrap gap-2">
          <PageAdminAwardPeriodSelect v-model="period" :interval="interval" />
          <USelect v-model="place" :items="places" size="lg" aria-label="Place" class="w-32" />
        </div>

        <section v-if="candidates" class="flex flex-col gap-2">
          <h3 class="text-sm! font-semibold text-toned">Winners of the months</h3>
          <ul v-if="candidates.length" class="flex flex-col divide-y divide-default rounded-lg border border-default px-3">
            <li v-for="{ resource, isHidden } in candidates" :key="resource.id" class="py-2">
              <PageAdminUploadRow :upload="resource" :is-hidden="isHidden">
                <PageAdminAddButton :name="resource.name" :is-added="isPlaced(resource)" :loading="savingId === resource.id" :disabled="!!savingId" @click="add(resource)" />
              </PageAdminUploadRow>
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No map won a month of {{ period }} yet.</p>
        </section>

        <PageAdminUserSearch v-if="target === 'user'" v-slot="{ user }">
          <PageAdminUserRow :user="user" :authors="user.authors">
            <PageAdminAddButton :name="user.name" :is-added="hasUser(user)" :loading="savingId === user.userId" :disabled="!!savingId" @click="addUser(user)" />
          </PageAdminUserRow>
        </PageAdminUserSearch>

        <section v-else class="flex flex-col gap-2">
          <h3 v-if="candidates" class="text-sm! font-semibold text-toned">Any other map</h3>
          <PageAdminUploadSearch v-slot="{ upload }" type="map">
            <PageAdminUploadRow :upload="upload">
              <PageAdminAddButton :name="upload.name" :is-added="isPlaced(upload)" :loading="savingId === upload.id" :disabled="!!savingId" @click="add(upload)" />
            </PageAdminUploadRow>
          </PageAdminUploadSearch>
        </section>
      </div>
    </UPageCard>

    <PageAdminAwardVoting v-if="interval !== 'once'" :award-id="id" @ended="refresh()" />

    <UPageCard icon="fas:trophy" title="Winners" :ui="{ container: 'min-w-0' }">
      <p v-if="!hasWinners" class="text-sm text-muted">Nobody has won yet.</p>

      <ul v-else-if="target === 'user'" class="flex flex-col divide-y divide-default">
        <li v-for="user in award?.users" :key="user.winId" class="py-2">
          <PageAdminUserRow :user="user">
            <UButton
              icon="fas:xmark"
              color="error"
              variant="ghost"
              size="sm"
              title="Remove"
              :aria-label="`Remove ${user.name}`"
              :loading="savingId === user.winId"
              :disabled="!!savingId"
              @click="remove(user.winId, user.name)"
            />
          </PageAdminUserRow>
        </li>
      </ul>

      <div v-else class="flex flex-col gap-5">
        <section v-for="group in groups" :key="group.period ?? ''" class="flex flex-col gap-1">
          <h3 v-if="group.period" class="text-sm! font-semibold text-toned">{{ formatPeriod(group.period) }}</h3>
          <ul class="flex flex-col divide-y divide-default">
            <li v-for="win in group.wins" :key="win.id" class="py-2">
              <PageAdminUploadRow :upload="win.resource" :is-hidden="win.isHidden">
                <span v-if="win.period" class="shrink-0 text-sm font-semibold" :class="{ 'text-highlighted': isWinner(win) }" :style="{ color: placeColors[win.place] }">{{
                  placeLabels[win.place]
                }}</span>
                <UButton
                  icon="fas:xmark"
                  color="error"
                  variant="ghost"
                  size="sm"
                  title="Remove"
                  :aria-label="`Remove ${win.resource.name}`"
                  :loading="savingId === win.id"
                  :disabled="!!savingId"
                  @click="remove(win.id, win.resource.name)"
                />
              </PageAdminUploadRow>
            </li>
          </ul>
        </section>
      </div>
    </UPageCard>
  </AppDashboardPanel>
</template>
