<script lang="ts" setup>
type Settings = {
  uploadChannelId: string | null;
  requestChannelId: string | null;
  releaseChannelId: string | null;
  reportChannelId: string | null;
  changeChannelId: string | null;
  isUploadPaused: boolean;
  uploadPauseMessage: string | null;
  isAutoPublished: boolean;
  isAnnounced: boolean;
  announcement: string | null;
  announcementUrl: string | null;
};

const MAX_MESSAGE_LENGTH = 200;
const MAX_ANNOUNCEMENT_LENGTH = 150;

const NONE = 'Do not send notifications';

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
  changeChannelId: settings.value?.changeChannelId ?? null,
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
          <USwitch v-model="form.isAnnounced" label="Display an announcement" description="Shown to all visitors at the top of the website, except in the studio and the admin panel." />

          <template v-if="form.isAnnounced">
            <UFormField
              label="Text"
              required
              :hint="`${form.announcement.length} / ${MAX_ANNOUNCEMENT_LENGTH}`"
              help="Visitors who have dismissed the announcement will see it again if the text or the link is changed."
            >
              <UInput v-model="form.announcement" :maxlength="MAX_ANNOUNCEMENT_LENGTH" required placeholder="Vote for the Map of the Month until Sunday!" size="lg" class="w-full" />
            </UFormField>

            <UFormField label="Link" hint="Optional" help="A page on this website, such as /awards/map-of-the-month, or a full address starting with https://">
              <UInput v-model="form.announcementUrl" :maxlength="300" placeholder="/awards/map-of-the-month" size="lg" class="w-full" />
            </UFormField>
          </template>
        </div>
      </UPageCard>

      <UPageCard icon="fab:discord" title="Discord" class="w-full">
        <div class="flex max-w-xl flex-col gap-6">
          <PageAdminChannelSelect v-model="form.uploadChannelId" label="Uploads" :none-label="NONE" hint="Receives uploads that require approval or were published without a review." />
          <PageAdminChannelSelect v-model="form.requestChannelId" label="Author requests" :none-label="NONE" hint="Receives new requests for an author name." />
          <PageAdminChannelSelect
            v-model="form.reportChannelId"
            label="Reports"
            :none-label="NONE"
            hint="Receives reports about uploads. Messages include the name of the reporting user, so access to this channel should be restricted."
          />
          <PageAdminChannelSelect
            v-model="form.changeChannelId"
            label="Changes"
            :none-label="NONE"
            hint="Receives every change to an upload, as listed under Changes in the studio. Messages include user names and private uploads, so access to this channel should be restricted."
          />
          <PageAdminChannelSelect v-model="form.releaseChannelId" label="New releases" :none-label="NONE" hint="Receives newly published uploads. Private uploads are excluded." />
        </div>
      </UPageCard>

      <UPageCard icon="fas:cloud-arrow-up" title="Uploads" class="w-full">
        <div class="flex max-w-xl flex-col gap-6">
          <USwitch
            v-model="form.isAutoPublished"
            label="Publish safe uploads without review"
            description="Applies to users who have previously submitted an upload that was published. Being listed as an author is not sufficient. A review is still required if the file check reports an issue, or after 10 uploads in one day."
          />

          <USwitch v-model="form.isUploadPaused" label="Pause uploads" description="While enabled, only administrators can submit uploads and new versions." />

          <UFormField v-if="form.isUploadPaused" label="Message" :hint="`${form.uploadPauseMessage.length} / ${MAX_MESSAGE_LENGTH}`" help="State the reason and when uploads are expected to resume.">
            <UInput v-model="form.uploadPauseMessage" :maxlength="MAX_MESSAGE_LENGTH" placeholder="Uploads are currently paused. Please try again later." size="lg" class="w-full" />
          </UFormField>
        </div>
      </UPageCard>

      <UButton type="submit" label="Save" icon="fas:floppy-disk" variant="solid" :disabled="!isChanged" :loading="isSaving" />
    </form>
  </AppDashboardPanel>
</template>
