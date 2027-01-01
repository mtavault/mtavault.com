/** A visitor with unusual activity. `user` is missing if nobody was logged in. */
export type UnusualVisitor = {
  id: string;
  user: { username: string; name: string; avatarUrl: string | null } | null;
  address: string;
  /** What the visitor calls itself */
  program: string;
  /** Different uploads, on days with unusually many */
  downloads: number;
  /** Repeated ones of the same upload */
  views: number;
  /** Minutes in which the request limit was exceeded */
  requests: number;
  firstAt: string;
  lastAt: string;
  blockedAt: string | null;
  isProgramBlocked: boolean;
  /** Not possible for browsers and MTA servers, as others use the same */
  canBlockProgram: boolean;
};

/** Shared by the sidebar and the list */
export const useUnusualVisitors = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('unusual-visitors', () => $api<UnusualVisitor[]>('/admin/abuse'));
};
