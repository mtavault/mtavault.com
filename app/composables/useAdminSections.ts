import { useAbility } from '@casl/vue';
import { adminSections } from '~/utils/admin';

/** Admin sections the current user may open */
export const useAdminSections = () => {
  const ability = useAbility();

  return computed(() => adminSections.filter((section) => section.subjects.some((subject) => ability.can('manage', subject))));
};
