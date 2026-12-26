import { toValue, type MaybeRefOrGetter } from 'vue';

/** Takes the username or the id */
export function useUserProfile(user: MaybeRefOrGetter<string>) {
  const key = computed(() => toValue(user));
  const { $api } = useNuxtApp();

  return useAsyncData(
    () => `user-${key.value}`,
    () => $api<any>(`/user/${encodeURIComponent(key.value)}`),
  );
}
