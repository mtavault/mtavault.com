/** Returns to the current page after the login */
export const useDiscordLogin = () => {
  const route = useRoute();
  const config = useRuntimeConfig().public;
  const { protocol, host } = useRequestURL();

  return () => {
    const state = {
      token: crypto.randomUUID(),
      path: route.fullPath,
    };

    const oauthURL = new URL('https://discord.com/api/oauth2/authorize');
    oauthURL.searchParams.set('client_id', config.discordClientID);
    oauthURL.searchParams.set('redirect_uri', new URL('login/oauth2', `${protocol}//${host}`).href);
    oauthURL.searchParams.set('response_type', 'code');
    oauthURL.searchParams.set('scope', 'identify email');
    oauthURL.searchParams.set('prompt', 'consent');
    oauthURL.searchParams.set('state', btoa(JSON.stringify(state)));

    localStorage.setItem('oauth-token', state.token);
    navigateTo(oauthURL.href, {
      external: true,
    });
  };
};
