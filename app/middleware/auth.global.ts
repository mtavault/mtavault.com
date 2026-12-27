import { useUserSession } from '~/composables/useUserSession';

export default defineNuxtRouteMiddleware(async () => {
  const { isHydrating, payload } = useNuxtApp();
  const { ready, load, refresh } = useUserSession();

  // The server has already loaded the user for this page
  if (isHydrating && payload.serverRendered) {
    onNuxtReady(refresh);
    return;
  }

  if (!ready.value) {
    await load();
    return;
  }

  // Not awaited, the page doesn't have to wait for it
  refresh();
});
