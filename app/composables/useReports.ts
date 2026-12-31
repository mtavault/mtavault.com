import type { ReportReason } from '~/utils/report';
import type { UploadSummary } from '~/utils/resource';

export type Report = {
  id: string;
  reason: ReportReason;
  message: string | null;
  createdAt: string;
  user: { username: string; displayName: string; avatarUrl: string | null } | null;
};

export type ReportedUpload = { isHidden: boolean; resource: UploadSummary & { id: string }; reports: Report[] };

/** Uploads with open reports, shared by the sidebar, the overview and the list */
export const useReports = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('open-reports', () => $api<ReportedUpload[]>('/report'));
};
