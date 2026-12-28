<script lang="ts" setup>
import { formatPeriod, getPeriodYear, isWinner, placeColors, placeLabels, type AdminAwardWin, type EditableAward } from '~/utils/award';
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

const { name, slug, interval } = award.value;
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

const remove = (win: AdminAwardWin) => change(win.id, () => $api(`/award/${id}/win/${win.id}`, { method: 'DELETE' }), `${win.resource.name} was removed`, `Could not remove ${win.resource.name}`);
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
        <p class="text-sm text-muted">Changes are online right away. In a tie, give several maps the same place.</p>

        <div v-if="interval !== 'once'" class="flex flex-wrap gap-2">
          <PageAdminAwardPeriodSelect v-model="period" :interval="interval" />
          <USelect v-model="place" :items="places" size="lg" aria-label="Place" class="w-32" />
        </div>

        <template v-if="candidates">
          <ul v-if="candidates.length" class="flex flex-col divide-y divide-default rounded-lg border border-default px-3">
            <li v-for="{ resource, isHidden } in candidates" :key="resource.id" class="py-2">
              <PageAdminUploadRow :upload="resource" :is-hidden="isHidden">
                <PageAdminAddButton :name="resource.name" :is-added="isPlaced(resource)" :loading="savingId === resource.id" :disabled="!!savingId" @click="add(resource)" />
              </PageAdminUploadRow>
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No map won a month of {{ period }} yet. Only those can win here.</p>
        </template>

        <PageAdminUploadSearch v-else v-slot="{ upload }" type="map">
          <PageAdminUploadRow :upload="upload">
            <PageAdminAddButton :name="upload.name" :is-added="isPlaced(upload)" :loading="savingId === upload.id" :disabled="!!savingId" @click="add(upload)" />
          </PageAdminUploadRow>
        </PageAdminUploadSearch>
      </div>
    </UPageCard>

    <UPageCard icon="fas:trophy" title="Winners" :ui="{ container: 'min-w-0' }">
      <p v-if="!wins.length" class="text-sm text-muted">Nobody has won yet.</p>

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
                  @click="remove(win)"
                />
              </PageAdminUploadRow>
            </li>
          </ul>
        </section>
      </div>
    </UPageCard>
  </AppDashboardPanel>
</template>
