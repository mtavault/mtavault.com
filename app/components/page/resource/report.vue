<script lang="ts" setup>
import { useUserSession } from '~/composables/useUserSession';
import { reportReasons } from '~/utils/report';
import type { VariantType } from '~/utils/resource';

const props = defineProps<{
  resource: { id: string; type: VariantType; name: string };
}>();

const { $api } = useNuxtApp();
const { loggedIn } = useUserSession();
const toast = useToast();

const isOpen = ref(false);

const open = () => {
  if (!loggedIn.value) {
    toast.add({ id: 'report-login', title: 'Log in to report this', description: 'You can log in with Discord at the top of the page.', icon: 'fas:flag' });
    return;
  }

  isOpen.value = true;
};

const send = (report: { reason: string; message: string }) => $api('/report', { method: 'POST', body: { resourceId: props.resource.id, ...report } });
</script>
<template>
  <UButton icon="fas:flag" color="neutral" variant="ghost" class="p-3" :title="`Report this ${resource.type}`" :aria-label="`Report this ${resource.type}`" @click="open" />

  <AppReportModal v-model:open="isOpen" :title="`Report ${resource.name}`" :reasons="reportReasons" :send="send" />
</template>
