import { useAdminSections } from '~/composables/useAdminSections';
import { adminSections } from '~/utils/admin';

export default defineNuxtRouteMiddleware((to) => {
  const allowed = useAdminSections().value;
  const section = adminSections.find((entry) => to.path.startsWith(entry.to));
  const canOpen = section ? allowed.includes(section) : allowed.length > 0;

  if (!canOpen) return abortNavigation(createError({ statusCode: 403, statusMessage: 'Not allowed', fatal: true }));
});
