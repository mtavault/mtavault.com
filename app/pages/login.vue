<script lang="ts" setup>
import vAutoAnimate from '@formkit/auto-animate';
import { useUserSession } from '~/composables/useUserSession';

definePageMeta({
  layout: 'blank',
});

useHead({
  title: 'OAuth2',
});

const { $api } = useNuxtApp();
const { load } = useUserSession();
const route = useRoute();
const toast = useToast();

const ready = ref(false);

const { code, state, error: loginError } = route.query;
const isCanceled = loginError === 'access_denied';
if ((!code && !isCanceled) || !state) {
  throw createError({ statusCode: 400, statusMessage: 'bad request.' });
}

const decodedState = JSON.parse(atob(state as string));
const { token, path } = decodedState;

const storedToken = localStorage.getItem('oauth-token');
if (!token || !token?.length || !storedToken || !storedToken?.length || token !== storedToken) {
  throw createError({ statusCode: 400, statusMessage: 'invalid response (possible csrf attack)' });
}

localStorage.removeItem('oauth-token');

const logIn = async () => {
  const requestURL = useRequestURL();
  await $api('/auth/oauth', {
    method: 'POST',
    body: {
      code,
      redirect_uri: requestURL.protocol + '//' + requestURL.host + requestURL.pathname,
    },
  });
  await load();
};

if (isCanceled) {
  toast.add({ id: 'oauth-canceled', color: 'neutral', title: 'The login was canceled', icon: 'fas:user-key' });
  // Going back should not lead here again
  await navigateTo(path, { replace: true });
} else {
  try {
    await logIn();
  } catch (err) {
    console.warn('Could not log in', err);

    toast.add({
      id: 'oauth-error',
      color: 'error',
      title: 'Could not log you in',
      icon: 'fas:user-key',
      description: 'Something went wrong while logging in. Please try again.',
    });
  } finally {
    ready.value = true;
    setTimeout(() => {
      navigateTo(path);
    }, 2000);
  }
}
</script>
<template>
  <div class="flex flex-col items-center justify-center flex-1" v-auto-animate>
    <div class="max-w-96 flex items-center flex-col">
      <AppHeaderLogo />
      <Loader />
    </div>
  </div>
</template>
