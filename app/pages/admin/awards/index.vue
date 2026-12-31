<script lang="ts" setup>
import { formatGoal, formatHolderCount, getAwardStat, removeGoal } from '~/utils/automatic-award';
import { awardIntervals, formatWinCount, type AdminAward } from '~/utils/award';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Awards', robots: 'noindex' });

const { $api } = useNuxtApp();
const toast = useToast();

const { data: awards, error, refresh } = await useAsyncData('admin-awards', () => $api<AdminAward[]>('/award/manage'));

const selected = ref<AdminAward>();
const isFormOpen = ref(false);
const isConfirmOpen = ref(false);
const isDeleting = ref(false);

const getInfo = ({ interval, target, rule, winCount }: AdminAward) => {
  const intervalLabel = awardIntervals.find((entry) => entry.value === interval)?.label;
  if (!rule) return `${intervalLabel}${target === 'user' ? ', for users' : ''} • ${formatWinCount(winCount)}`;

  const stat = getAwardStat(rule.stat);

  return `${stat?.label}: ${rule.goals.map(formatGoal).join(' / ')} • ${formatHolderCount(winCount, stat?.target ?? null)}`;
};

/** Names of automatic awards can have a placeholder */
const getName = (award: AdminAward) => removeGoal(award.name);

const groups = computed(() => [
  {
    title: 'Manual',
    icon: 'fas:trophy',
    text: 'Winners are selected by administrators or the community and receive a badge on their page or profile.',
    awards: awards.value?.filter((award) => !award.rule) ?? [],
  },
  { title: 'Automatic', icon: 'fas:bolt', text: 'Maps and users receive these automatically upon reaching a goal.', awards: awards.value?.filter((award) => award.rule) ?? [] },
]);

const openForm = (award?: AdminAward) => {
  selected.value = award;
  isFormOpen.value = true;
};

const confirm = (award: AdminAward) => {
  selected.value = award;
  isConfirmOpen.value = true;
};

const remove = async () => {
  const award = selected.value;
  if (!award) return;

  isDeleting.value = true;

  try {
    await $api(`/award/${award.id}`, { method: 'DELETE' });
    toast.add({ title: `${getName(award)} was deleted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not delete ${getName(award)}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isDeleting.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Awards">
    <AppLoadError v-if="error" title="Could not load the awards" @retry="refresh()" />

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-muted">Awards are shown on maps and profiles.</p>
        <UButton label="New award" icon="fas:plus" variant="solid" @click="openForm()" />
      </div>

      <UPageCard v-for="group in groups" :key="group.title" :icon="group.icon" :title="group.title" :ui="{ container: 'min-w-0' }">
        <div class="flex flex-col gap-3">
          <p class="text-sm text-muted">{{ group.text }}</p>
          <p v-if="!group.awards.length" class="text-sm text-muted">There are no awards yet.</p>

          <ul v-else class="flex flex-col divide-y divide-default">
            <li v-for="award in group.awards" :key="award.id" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3 text-sm">
              <div class="flex min-w-0 flex-col gap-1.5">
                <NuxtLink v-if="!award.rule" :to="`/admin/awards/${award.id}`" class="flex min-w-0 rounded-full"><AwardBadge :award="award" /></NuxtLink>
                <div v-else class="flex min-w-0"><AwardBadge :award="{ ...award, name: getName(award) }" /></div>
                <p class="text-xs text-muted tabular-nums">{{ getInfo(award) }}</p>
              </div>

              <div class="flex shrink-0 gap-2">
                <template v-if="!award.rule">
                  <UButton :to="`/admin/awards/${award.id}`" label="Winners" icon="fas:trophy" color="neutral" size="sm" :aria-label="`Winners of ${award.name}`" />
                  <UButton :to="`/awards/${award.slug}`" icon="fas:arrow-up-right-from-square" color="neutral" size="sm" title="View page" :aria-label="`View ${award.name}`" />
                </template>
                <UButton icon="fas:pen" color="neutral" size="sm" title="Edit" :aria-label="`Edit ${getName(award)}`" @click="openForm(award)" />
                <UButton icon="fas:trash" color="error" size="sm" title="Delete" :aria-label="`Delete ${getName(award)}`" @click="confirm(award)" />
              </div>
            </li>
          </ul>
        </div>
      </UPageCard>
    </template>

    <PageAdminAwardForm v-model:open="isFormOpen" :award="selected" :awards="awards ?? []" @saved="refresh()" />

    <AppConfirmModal v-model:open="isConfirmOpen" title="Delete this award?" confirm-label="Delete award" :loading="isDeleting" @confirm="remove">
      <p v-if="selected" class="text-sm text-toned">
        <strong>{{ getName(selected) }}</strong> will be deleted and removed from everyone who has received it. Maps remain online. This action cannot be undone.
      </p>
    </AppConfirmModal>
  </AppDashboardPanel>
</template>
