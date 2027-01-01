<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router';
import { useAbility } from '@casl/vue';
import { useOwnAuthors } from '~/composables/useOwnAuthors';
import { useUploadPause } from '~/composables/useUploadPause';
import type { PickedFile, ResourceUpload, SubmittedUpload } from '~/composables/useResourceUpload';
import { typeLabels, type VariantType } from '~/utils/resource';
import { useResourceTags } from '~/composables/useResourceTags';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Upload', robots: 'noindex' });

const ability = useAbility();

const [{ data: tags, refresh: refreshTags }, { data: ownAuthors, error, refresh }, { data: pause }] = await Promise.all([useResourceTags(), useOwnAuthors(), useUploadPause()]);

// A pause is only for users who can't manage what they upload
const isTeam = Object.keys(typeLabels).some((value) => ability.can('manage', value));

/** Missing after an import from GitHub */
const picked = shallowRef<PickedFile>();
const retry = shallowRef<PickedFile>();
const upload = ref<ResourceUpload>();
const submitted = ref<SubmittedUpload>();

const isReviewed = computed(() => Boolean(upload.value && !ability.can('manage', upload.value.type)));
const otherTypes = computed(() => picked.value?.types.filter((type) => type !== upload.value?.type) ?? []);

const onUploaded = (value: ResourceUpload, file?: PickedFile) => {
  upload.value = value;
  picked.value = file;
  retry.value = undefined;
};

/** Everything is read in another way, so the file has to be sent again */
const changeType = (type: VariantType) => {
  retry.value = picked.value && { ...picked.value, type };
  upload.value = undefined;
};

const onCreated = (value: SubmittedUpload) => {
  submitted.value = value;
  upload.value = undefined;

  // The next upload needs the new author name and tags
  refresh();
  refreshTags();
};

const isDiscardOpen = ref(false);
/** Where someone wanted to go instead */
const nextPage = shallowRef<RouteLocationRaw>();

const restart = () => {
  nextPage.value = undefined;
  isDiscardOpen.value = true;
};

const discard = async () => {
  isDiscardOpen.value = false;
  upload.value = undefined;

  if (nextPage.value) await navigateTo(nextPage.value);
};

const detailsForm = useTemplateRef('detailsForm');

onBeforeRouteLeave((to) => {
  // Without the form there is nothing to submit or discard, for example after a logout
  if (!upload.value || !detailsForm.value) return true;

  nextPage.value = to.fullPath;
  isDiscardOpen.value = true;
  return false;
});

useEventListener('beforeunload', (event) => {
  if (upload.value) event.preventDefault();
});
</script>
<template>
  <AppDashboardPanel title="Upload">
    <PageStudioUploadDone v-if="submitted" :upload="submitted" @restart="submitted = undefined" />
    <AppLoadError v-else-if="error" title="Could not load this page" @retry="refresh()" />
    <LazyPageStudioUploadDetailsForm
      v-else-if="upload"
      ref="detailsForm"
      :key="upload.id"
      :upload="upload"
      :tags="tags"
      :own-authors="ownAuthors"
      :is-reviewed="isReviewed"
      :other-types="otherTypes"
      @created="onCreated"
      @restart="restart"
      @change-type="changeType"
    />
    <UEmpty v-else-if="pause.message && !isTeam" icon="fas:circle-pause" title="Uploads are paused" :description="pause.message" />
    <template v-else>
      <UAlert v-if="pause.message" color="warning" variant="soft" icon="fas:circle-pause" title="Uploads are paused" description="Only administrators can currently submit uploads." />
      <PageStudioUploadFilePicker :retry="retry" @uploaded="onUploaded" />
    </template>

    <AppConfirmModal v-model:open="isDiscardOpen" title="Discard this upload?" description="Your details will be lost." confirm-label="Discard" @confirm="discard" />
  </AppDashboardPanel>
</template>
