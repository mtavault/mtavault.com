<script lang="ts" setup>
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

const getInfo = ({ interval, winCount }: AdminAward) => `${awardIntervals.find((entry) => entry.value === interval)?.label} • ${formatWinCount(winCount)}`;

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
    toast.add({ title: `${award.name} was deleted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not delete ${award.name}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isDeleting.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Awards">
    <AppLoadError v-if="error" title="Could not load the awards" @retry="refresh()" />

    <UPageCard v-else icon="fas:award" title="All Awards">
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-muted">Winning maps get a badge on their page. Every award has its own page with all winners.</p>
          <UButton label="New award" icon="fas:plus" variant="solid" @click="openForm()" />
        </div>

        <p v-if="!awards?.length" class="text-sm text-muted">There are no awards yet.</p>

        <ul v-else class="flex flex-col divide-y divide-default">
          <li v-for="award in awards" :key="award.id" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3 text-sm">
            <div class="flex min-w-0 flex-col gap-1.5">
              <NuxtLink :to="`/admin/awards/${award.id}`" class="flex min-w-0 rounded-full"><AwardBadge :award="award" /></NuxtLink>
              <p class="text-xs text-muted tabular-nums">{{ getInfo(award) }}</p>
            </div>

            <div class="flex shrink-0 gap-2">
              <UButton :to="`/admin/awards/${award.id}`" label="Winners" icon="fas:trophy" color="neutral" size="sm" :aria-label="`Winners of ${award.name}`" />
              <UButton :to="`/awards/${award.slug}`" icon="fas:arrow-up-right-from-square" color="neutral" size="sm" title="View page" :aria-label="`View ${award.name}`" />
              <UButton icon="fas:pen" color="neutral" size="sm" title="Edit" :aria-label="`Edit ${award.name}`" @click="openForm(award)" />
              <UButton icon="fas:trash" color="error" size="sm" title="Delete" :aria-label="`Delete ${award.name}`" @click="confirm(award)" />
            </div>
          </li>
        </ul>
      </div>
    </UPageCard>

    <PageAdminAwardForm v-model:open="isFormOpen" :award="selected" :awards="awards ?? []" @saved="refresh()" />

    <AppConfirmModal v-model:open="isConfirmOpen" title="Delete this award?" confirm-label="Delete award" :loading="isDeleting" @confirm="remove">
      <p v-if="selected" class="text-sm text-toned">
        <strong>{{ selected.name }}</strong> is deleted with its page and all of its winners. The maps stay online. This action cannot be undone.
      </p>
    </AppConfirmModal>
  </AppDashboardPanel>
</template>
