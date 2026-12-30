<script lang="ts" setup>
type Settings = {
  uploadChannelId: string | null;
  requestChannelId: string | null;
  releaseChannelId: string | null;
  isUploadPaused: boolean;
  uploadPauseMessage: string | null;
};

const MAX_MESSAGE_LENGTH = 200;

const NONE = "Don't post them";

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Settings', robots: 'noindex' });

const { $api } = useNuxtApp();
const toast = useToast();

const { data: settings, error, refresh } = await useAsyncData('admin-settings', () => $api<Settings>('/settings'));

const getForm = () => ({
  uploadChannelId: settings.value?.uploadChannelId ?? null,
  requestChannelId: settings.value?.requestChannelId ?? null,
  releaseChannelId: settings.value?.releaseChannelId ?? null,
  isUploadPaused: settings.value?.isUploadPaused ?? false,
  uploadPauseMessage: settings.value?.uploadPauseMessage ?? '',
});

const form = ref(getForm());
const isSaving = ref(false);

watch(settings, () => (form.value = getForm()));

const isChanged = computed(() => JSON.stringify(form.value) !== JSON.stringify(getForm()));

const save = async () => {
  isSaving.value = true;

  try {
    settings.value = await $api<Settings>('/settings', { method: 'PATCH', body: form.value });
    toast.add({ title: 'Settings saved', icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not save the settings', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  isSaving.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Settings">
    <AppLoadError v-if="error" title="Could not load the settings" @retry="refresh()" />

    <form v-else class="flex flex-col items-start gap-6" @submit.prevent="save">
      <UPageCard icon="fab:discord" title="Discord" class="w-full">
        <div class="flex max-w-xl flex-col gap-6">
          <PageAdminChannelSelect v-model="form.uploadChannelId" label="Waiting uploads" :none-label="NONE" hint="The bot posts every upload here that waits for approval." />
          <PageAdminChannelSelect v-model="form.requestChannelId" label="Author requests" :none-label="NONE" hint="The bot posts every request for an author name here." />
          <PageAdminChannelSelect v-model="form.releaseChannelId" label="New releases" :none-label="NONE" hint="The bot posts every upload here once it is published, except private ones." />
        </div>
      </UPageCard>

      <UPageCard icon="fas:cloud-arrow-up" title="Uploads" class="w-full">
        <div class="flex max-w-xl flex-col gap-6">
          <USwitch v-model="form.isUploadPaused" label="Pause uploads" description="Only the team can upload and add new versions until you turn this off." />

          <UFormField v-if="form.isUploadPaused" label="Message" :hint="`${form.uploadPauseMessage.length} / ${MAX_MESSAGE_LENGTH}`" help="Tell everyone why, and when they can upload again.">
            <UInput v-model="form.uploadPauseMessage" :maxlength="MAX_MESSAGE_LENGTH" placeholder="Uploads are paused right now. Please try again later." size="lg" class="w-full" />
          </UFormField>
        </div>
      </UPageCard>

      <UButton type="submit" label="Save" icon="fas:floppy-disk" variant="solid" :disabled="!isChanged" :loading="isSaving" />
    </form>
  </AppDashboardPanel>
</template>
