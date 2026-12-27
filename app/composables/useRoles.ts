import type { AdminRole } from '~/utils/role';

/** Shared by the pages for roles and users */
export const useRoles = () => {
  const { $api } = useNuxtApp();

  return useAsyncData('admin-roles', () => $api<AdminRole[]>('/role'));
};
