/** Whether something can be loaded from YouTube without asking, see "cookieConsent" in the Nuxt config */
export const useYoutubeConsent = () => {
  const { preferences, updatePreferences, hasUserMadeChoice } = useCookieConsent();

  const isAllowed = computed(() => preferences.value.youtube === true);
  const allow = () => updatePreferences({ ...preferences.value, youtube: true });

  return { preferences, isAllowed, allow, hasUserMadeChoice };
};
