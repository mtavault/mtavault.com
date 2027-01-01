<script lang="ts" setup>
import { useCommentReports, type ReportedComment } from '~/composables/useCommentReports';
import type { CommentPreview } from '~/utils/comment';
import { commentReportReasons } from '~/utils/report';

type CommentList = { total: number; pageSize: number; data: CommentPreview[] };

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Comments', robots: 'noindex' });

const { $api } = useNuxtApp();
const route = useRoute();
const toast = useToast();

const view = computed(() => (route.query.view === 'newest' ? 'newest' : 'reported'));
const page = computed(() => Math.max(1, Math.trunc(Number(route.query.page)) || 1));

const [{ data: reported, error: reportedError, refresh: refreshReported }, { data: newest, error: newestError, refresh: refreshNewest }] = await Promise.all([
  useCommentReports(),
  useAsyncData('admin-comments', () => $api<CommentList>('/admin/comments', { query: { page: page.value } }), { watch: [page] }),
]);

const views = computed(() => [
  { value: 'reported', to: { query: {} }, label: reported.value?.length ? `Reported (${reported.value.length.toLocaleString('en-US')})` : 'Reported' },
  { value: 'newest', to: { query: { view: 'newest' } }, label: 'Newest' },
]);

const results = useTemplateRef<HTMLElement>('results');

const goToPage = (number: number) => {
  navigateTo({ query: { view: 'newest', page: number > 1 ? number : undefined } });
  // Only a part of the page scrolls
  results.value?.scrollIntoView({ behavior: 'smooth' });
};

const savingId = ref<string>();

const save = async (id: string, run: () => Promise<unknown>, success: string, failure: string) => {
  savingId.value = id;

  try {
    await run();
    toast.add({ title: success, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: failure, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await Promise.all([refreshReported(), refreshNewest()]);
  savingId.value = undefined;
};

const dismiss = ({ id, reports }: ReportedComment) =>
  save(id, () => $api(`/admin/comments/${id}/reports`, { method: 'PATCH', body: { ids: reports.map((report) => report.id) } }), 'Report dismissed', 'Could not save your decision');

const isConfirming = ref(false);
/** The one the dialog is about */
const selected = ref<CommentPreview>();

const askToDelete = (comment: CommentPreview) => {
  selected.value = comment;
  isConfirming.value = true;
};

const remove = async ({ id }: CommentPreview) => {
  await save(id, () => $api(`/comment/${id}`, { method: 'DELETE' }), 'Comment deleted', 'Could not delete the comment');
  isConfirming.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Comments">
    <AppSwitch :model-value="view" :items="views" label="Show" />

    <template v-if="view === 'reported'">
      <AppLoadError v-if="reportedError" title="Could not load the reports" @retry="refreshReported()" />
      <UEmpty v-else-if="!reported?.length" icon="fas:check" title="No reported comments" description="New reports will appear here." />

      <ul v-else class="flex flex-col gap-4">
        <li v-for="comment in reported" :key="comment.id">
          <UPageCard :ui="{ container: 'min-w-0' }">
            <div class="flex flex-col gap-4">
              <PageResourceCommentsPreview :comment="comment" />

              <PageAdminReportList :reports="comment.reports" :reasons="commentReportReasons" />

              <div class="flex justify-end gap-2">
                <UButton label="Dismiss" icon="fas:xmark" color="neutral" :disabled="!!savingId" @click="dismiss(comment)" />
                <UButton label="Delete" icon="fas:trash" color="error" :disabled="!!savingId" @click="askToDelete(comment)" />
              </div>
            </div>
          </UPageCard>
        </li>
      </ul>
    </template>

    <template v-else>
      <AppLoadError v-if="newestError" title="Could not load the comments" @retry="refreshNewest()" />
      <UEmpty v-else-if="!newest?.total" icon="fas:comments" title="No comments" description="New comments will appear here." />

      <div v-else ref="results" class="flex scroll-mt-40 flex-col gap-6">
        <UPageCard :ui="{ container: 'min-w-0' }">
          <ul class="flex flex-col divide-y divide-default">
            <li v-for="comment in newest.data" :key="comment.id" class="py-4 first:pt-0 last:pb-0">
              <PageResourceCommentsPreview :comment="comment">
                <UButton
                  icon="fas:trash"
                  color="error"
                  variant="ghost"
                  size="sm"
                  class="self-start"
                  title="Delete"
                  :aria-label="`Delete the comment of ${comment.user?.displayName || comment.user?.username || 'a deleted user'}`"
                  :disabled="!!savingId"
                  @click="askToDelete(comment)"
                />
              </PageResourceCommentsPreview>
            </li>
          </ul>
        </UPageCard>

        <AppPagination :page="page" :limit="newest.pageSize" :total="newest.total" @update:page="goToPage" />
      </div>
    </template>

    <AppConfirmModal
      v-if="selected"
      v-model:open="isConfirming"
      title="Delete this comment?"
      :description="selected.isReply ? 'This action cannot be undone.' : 'This also deletes all replies to it. This action cannot be undone.'"
      confirm-label="Delete"
      :loading="savingId === selected.id"
      @confirm="remove(selected)"
    />
  </AppDashboardPanel>
</template>
