<script lang="ts" setup>
import { useUnusualVisitors, type UnusualVisitor } from '~/composables/useUnusualVisitors';
import { formatCount, formatTimeAgo } from '~/utils/format';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Abuse', robots: 'noindex' });

const { $api } = useNuxtApp();
const toast = useToast();

const { data: visitors, error, refresh } = await useUnusualVisitors();

const savingId = ref<string>();

const isConfirming = ref(false);
/** The one the dialog is about */
const selected = ref<UnusualVisitor>();

const getName = ({ user, program }: UnusualVisitor) => user?.name || program || 'Unknown program';

/** What was unusual, only the ones that happened */
const getActivities = ({ downloads, views, requests }: UnusualVisitor) =>
  [
    { icon: 'fas:download', label: 'Bulk downloads', count: downloads, text: downloads.toLocaleString('en-US') },
    { icon: 'fas:eye', label: 'Repeated views', count: views, text: views.toLocaleString('en-US') },
    { icon: 'fas:gauge-high', label: 'Request limit exceeded', count: requests, text: formatCount(requests, 'time') },
  ].filter(({ count }) => count > 0);

const askToBlock = (visitor: UnusualVisitor) => {
  selected.value = visitor;
  isConfirming.value = true;
};

const setBlocked = async (visitor: UnusualVisitor, isBlocked: boolean, isProgramBlocked = false) => {
  savingId.value = visitor.id;

  try {
    await $api('/admin/abuse', { method: 'PATCH', body: { id: visitor.id, isBlocked, isProgramBlocked } });
    toast.add({ title: isBlocked ? 'Visitor blocked' : 'Visitor unblocked', description: getName(visitor), icon: 'fas:check', color: 'success' });
    isConfirming.value = false;
  } catch (err: any) {
    toast.add({ title: 'Could not save your decision', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  savingId.value = undefined;
};
</script>
<template>
  <AppDashboardPanel title="Abuse">
    <p class="text-sm text-muted">
      Visitors with an unusual number of downloads, views or requests, and visitors blocked by an administrator. Bulk downloads and repeated views are not counted. Entries are deleted 30 days after
      the last activity, unless the visitor is blocked.
    </p>

    <AppLoadError v-if="error" title="Could not load the visitors" @retry="refresh()" />
    <UEmpty v-else-if="!visitors?.length" icon="fas:check" title="No unusual activity" description="Visitors with an unusual number of downloads, views or requests will appear here." />

    <ul v-else class="flex flex-col gap-4">
      <li v-for="visitor in visitors" :key="visitor.id">
        <UPageCard>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-4">
            <div class="flex min-w-0 flex-1 basis-72 flex-col gap-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <ResourceAuthor v-if="visitor.user" :author="visitor.user" />
                <p class="min-w-0 font-semibold wrap-anywhere text-highlighted">{{ visitor.program || 'Unknown program' }}</p>
                <UBadge v-if="visitor.blockedAt" :label="visitor.isProgramBlocked ? 'Blocked with program' : 'Blocked'" icon="fas:ban" color="error" variant="soft" class="rounded-full px-2.5" />
              </div>

              <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted tabular-nums">
                <span class="wrap-anywhere">{{ visitor.address }}</span>
                <span aria-hidden="true">•</span>
                <time :datetime="visitor.lastAt" :title="new Date(visitor.lastAt).toLocaleString('en-US')">{{ formatTimeAgo(visitor.lastAt) }}</time>
              </p>

              <ul v-if="getActivities(visitor).length" class="flex flex-wrap gap-2">
                <li v-for="activity in getActivities(visitor)" :key="activity.label">
                  <UBadge :icon="activity.icon" :label="`${activity.label}: ${activity.text}`" color="neutral" variant="soft" class="rounded-full px-2.5 tabular-nums" />
                </li>
              </ul>
            </div>

            <UButton v-if="visitor.blockedAt" label="Unblock" icon="fas:lock-open" color="neutral" :loading="savingId === visitor.id" :disabled="!!savingId" @click="setBlocked(visitor, false)" />
            <UButton v-else label="Block" icon="fas:ban" color="error" :disabled="!!savingId" @click="askToBlock(visitor)" />
          </div>
        </UPageCard>
      </li>
    </ul>

    <PageAdminBlockModal v-if="selected" v-model:open="isConfirming" :visitor="selected" :loading="savingId === selected.id" @confirm="setBlocked(selected, true, $event)" />
  </AppDashboardPanel>
</template>
