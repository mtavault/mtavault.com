<script lang="ts" setup>
import { formatTimeAgo } from '~/utils/format';
import { removalReasons, type Removal } from '~/utils/removal';
import { reportReasons } from '~/utils/report';
import { typeIcons, typeLabels } from '~/utils/resource';

type RemovalPage = { total: number; pageSize: number; data: Removal[] };

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Removed uploads', robots: 'noindex' });

const { $api } = useNuxtApp();
const route = useRoute();
const toast = useToast();

const page = computed(() => Math.max(1, Math.trunc(Number(route.query.page)) || 1));

const { data: removals, error, refresh } = await useAsyncData('admin-removals', () => $api<RemovalPage>('/removal', { query: { page: page.value } }), { watch: [page] });

const results = useTemplateRef<HTMLElement>('results');

const goToPage = (number: number) => {
  navigateTo({ query: { page: number > 1 ? number : undefined } });
  // Only a part of the page scrolls
  results.value?.scrollIntoView({ behavior: 'smooth' });
};

const selected = ref<Removal>();
const isUnblockOpen = ref(false);
const isSaving = ref(false);

const askToUnblock = (removal: Removal) => {
  selected.value = removal;
  isUnblockOpen.value = true;
};

const unblock = async () => {
  if (!selected.value) return;

  isSaving.value = true;

  try {
    await $api(`/removal/${selected.value.id}/block`, { method: 'DELETE' });
    isUnblockOpen.value = false;
    toast.add({ title: `${selected.value.name} can be uploaded again`, icon: 'fas:check', color: 'success' });
    await refresh();
  } catch (err: any) {
    toast.add({ title: 'Could not save your decision', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSaving.value = false;
  }
};

const formatDate = (date: string) => new Date(date).toLocaleString('en-US');
</script>
<template>
  <AppDashboardPanel title="Removed uploads">
    <p class="text-sm text-muted">Uploads that were deleted or rejected, with the reports about them. Entries are deleted after four years, but files removed for copyright reasons stay blocked.</p>

    <AppLoadError v-if="error" title="Could not load the removed uploads" @retry="refresh()" />
    <UEmpty v-else-if="!removals?.total" icon="fas:trash" title="No removed uploads" description="Deleted and rejected uploads will appear here." />

    <div v-else ref="results" class="flex scroll-mt-40 flex-col gap-6">
      <ul class="flex flex-col gap-4">
        <li v-for="removal in removals.data" :key="removal.id">
          <UPageCard :ui="{ container: 'min-w-0' }">
            <div class="flex flex-col gap-4 text-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="flex min-w-0 items-start gap-3">
                  <UIcon :name="typeIcons[removal.type]" class="mt-1 size-4 shrink-0 text-muted" :title="typeLabels[removal.type]" />
                  <div class="min-w-0">
                    <p class="text-base font-semibold wrap-anywhere text-highlighted">{{ removal.name }}</p>
                    <p v-if="removal.authors.length" class="wrap-anywhere text-muted">by {{ removal.authors.join(', ') }}</p>
                  </div>
                </div>

                <div class="flex flex-wrap gap-2">
                  <UBadge :label="removalReasons[removal.reason]?.label" :icon="removalReasons[removal.reason]?.icon" color="neutral" variant="soft" class="rounded-full px-2.5" />
                  <UBadge v-if="removal.isBlocked" label="Blocked" icon="fas:lock" color="warning" variant="soft" class="rounded-full px-2.5" title="The same files cannot be uploaded again" />
                </div>
              </div>

              <dl class="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                <div class="flex flex-wrap items-center gap-2">
                  <dt class="text-muted">{{ removal.wasPublished ? 'Deleted' : 'Rejected' }}</dt>
                  <dd class="flex flex-wrap items-center gap-2">
                    <time :datetime="removal.removedAt" :title="formatTimeAgo(removal.removedAt)">{{ formatDate(removal.removedAt) }}</time>
                    <template v-if="removal.removedBy">
                      by
                      <ResourceAuthor :author="{ name: removal.removedBy.displayName || removal.removedBy.username, username: removal.removedBy.username, avatarUrl: removal.removedBy.avatarUrl }" />
                    </template>
                  </dd>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <dt class="text-muted">Uploaded</dt>
                  <dd class="flex flex-wrap items-center gap-2">
                    <time :datetime="removal.uploadedAt" :title="formatTimeAgo(removal.uploadedAt)">{{ formatDate(removal.uploadedAt) }}</time>
                    <template v-if="removal.uploader">
                      by <ResourceAuthor :author="{ name: removal.uploader.displayName || removal.uploader.username, username: removal.uploader.username, avatarUrl: removal.uploader.avatarUrl }" />
                    </template>
                  </dd>
                </div>
              </dl>

              <p v-if="removal.note" class="wrap-anywhere whitespace-pre-line text-toned">{{ removal.note }}</p>

              <PageAdminReportList v-if="removal.reports.length" :reports="removal.reports" :reasons="reportReasons" />

              <UButton v-if="removal.isBlocked" label="Allow again" icon="fas:lock-open" color="neutral" size="sm" class="self-end" @click="askToUnblock(removal)" />
            </div>
          </UPageCard>
        </li>
      </ul>

      <AppPagination :page="page" :total="removals.total" :limit="removals.pageSize" @update:page="goToPage" />
    </div>

    <AppConfirmModal
      v-model:open="isUnblockOpen"
      :title="`Allow ${selected?.name} again?`"
      description="The same files can be uploaded again, for example because the uploader has shown a permission. The upload itself is not restored."
      confirm-label="Allow again"
      confirm-color="primary"
      :loading="isSaving"
      @confirm="unblock"
    />
  </AppDashboardPanel>
</template>
