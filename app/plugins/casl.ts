import { createMongoAbility } from '@casl/ability';
import { abilitiesPlugin } from '@casl/vue';
import { useUserSession } from '~/composables/useUserSession';

const GUEST_RULES = [{ action: 'read', subject: 'all' }];

export default defineNuxtPlugin((nuxtApp) => {
  const { user } = useUserSession();
  const getRules = () => (user.value ? (user.value.role?.rules ?? []) : GUEST_RULES);
  const ability = createMongoAbility(getRules());

  nuxtApp.vueApp.use(abilitiesPlugin, ability, { useGlobalProperties: true });

  // Sync, the middleware of the admin pages checks the permissions right after the user was loaded
  watch(user, () => ability.update(getRules()), { flush: 'sync' });
});
