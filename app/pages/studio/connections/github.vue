<script lang="ts" setup>
definePageMeta({ layout: 'blank' });
useHead({ title: 'GitHub' });

const { $api } = useNuxtApp();
const { code, state } = useRoute().query;
const toast = useToast();

const connect = async () => {
  // Someone who cancels on GitHub comes back without a code
  if (!code) return;

  try {
    const { username } = await $api<{ username: string }>('/auth/github', { method: 'POST', body: { code, state } });
    toast.add({ title: 'GitHub connected', description: `${username} is now connected to your account.`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not connect GitHub', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }
};

onMounted(async () => {
  await connect();
  // The code only works once, so nobody should come back to this page
  await navigateTo('/studio/connections', { replace: true });
});
</script>
<template>
  <div class="flex flex-1 flex-col items-center justify-center">
    <AppHeaderLogo />
    <Loader />
  </div>
</template>
