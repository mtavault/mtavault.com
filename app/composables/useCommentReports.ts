import type { CommentPreview } from '~/utils/comment';
import type { Report } from './useReports';

export type ReportedComment = CommentPreview & { reports: Report[] };

/** Comments with open reports, shared by the sidebar, the overview and the list */
export const useCommentReports = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('open-comment-reports', () => $api<ReportedComment[]>('/admin/comments/reported'));
};
