<script lang="ts" setup>
type Settings = {
  uploadChannelId: string | null;
  requestChannelId: string | null;
  releaseChannelId: string | null;
  reportChannelId: string | null;
  isUploadPaused: boolean;
  uploadPauseMessage: string | null;
  isAutoPublished: boolean;
  isAnnounced: boolean;
  announcement: string | null;
  announcementUrl: string | null;
};

const MAX_MESSAGE_LENGTH = 200;
const MAX_ANNOUNCEMENT_LENGTH = 150;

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
  reportChannelId: settings.value?.reportChannelId ?? null,
  isUploadPaused: settings.value?.isUploadPaused ?? false,
  uploadPauseMessage: settings.value?.uploadPauseMessage ?? '',
  isAutoPublished: settings.value?.isAutoPublished ?? false,
  isAnnounced: settings.value?.isAnnounced ?? false,
  announcement: settings.value?.announcement ?? '',
  announcementUrl: settings.value?.announcementUrl ?? '',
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
      <UPageCard icon="fas:bullhorn" title="Announcement" class="w-full">
        <div class="flex max-w-xl flex-col gap-6">
          <USwitch v-model="form.isAnnounced" label="Show an announcement" description="Everyone sees it at the top of the website, except in the studio and the admin area." />

          <template v-if="form.isAnnounced">
            <UFormField label="Text" required :hint="`${form.announcement.length} / ${MAX_ANNOUNCEMENT_LENGTH}`" help="Whoever closes it sees it again once you change the text or the link.">
              <UInput v-model="form.announcement" :maxlength="MAX_ANNOUNCEMENT_LENGTH" required placeholder="Vote for the Map of the Month until Sunday!" size="lg" class="w-full" />
            </UFormField>

            <UFormField label="Link" hint="Optional" help="A page like /awards/map-of-the-month, or an address that starts with https://">
              <UInput v-model="form.announcementUrl" :maxlength="300" placeholder="/awards/map-of-the-month" size="lg" class="w-full" />
            </UFormField>
          </template>
        </div>
      </UPageCard>

      <UPageCard icon="fab:discord" title="Discord" class="w-full">
        <div class="flex max-w-xl flex-col gap-6">
          <PageAdminChannelSelect
            v-model="form.uploadChannelId"
            label="Waiting uploads"
            :none-label="NONE"
            hint="The bot posts every upload here that waits for approval or went online without one."
          />
          <PageAdminChannelSelect v-model="form.requestChannelId" label="Author requests" :none-label="NONE" hint="The bot posts every request for an author name here." />
          <PageAdminChannelSelect
            v-model="form.reportChannelId"
            label="Reports"
            :none-label="NONE"
            hint="The bot posts every report about an upload here. It names who sent it, so only the team should see this channel."
          />
          <PageAdminChannelSelect v-model="form.releaseChannelId" label="New releases" :none-label="NONE" hint="The bot posts every upload here once it is published, except private ones." />
        </div>
      </UPageCard>

      <UPageCard icon="fas:cloud-arrow-up" title="Uploads" class="w-full">
        <div class="flex max-w-xl flex-col gap-6">
          <USwitch
            v-model="form.isAutoPublished"
            label="Publish safe uploads right away"
            description="For users who already uploaded something that got published. Being listed as an author does not count. Their files still wait for a review if the check finds something, or after 10 uploads in a day."
          />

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
