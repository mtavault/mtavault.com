<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { useOwnAuthors } from '~/composables/useOwnAuthors';
import { useUploadPause } from '~/composables/useUploadPause';
import type { ResourceUpload } from '~/composables/useResourceUpload';
import { typeLabels, typePaths, type VariantType } from '~/utils/resource';
import { useResourceTags } from '~/composables/useResourceTags';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Upload', robots: 'noindex' });

const ability = useAbility();
const toast = useToast();

const [{ data: tags }, { data: ownAuthors, error, refresh }, { data: pause }] = await Promise.all([useResourceTags(), useOwnAuthors(), useUploadPause()]);

// A pause is only for users who can't manage what they upload
const isTeam = Object.keys(typeLabels).some((value) => ability.can('manage', value));

const type = ref<VariantType>('map');
const upload = ref<ResourceUpload>();
const isReviewed = computed(() => !ability.can('manage', type.value));

const getWaitingText = () => (isReviewed.value ? 'It will be published once it has been approved.' : 'You can approve it on the Uploads page of the admin panel.');

const onCreated = async (slug: string, isPublished: boolean) => {
  upload.value = undefined;
  // The next upload needs the new author name
  clearNuxtData('own-authors');

  toast.add({
    title: isPublished ? `Your ${type.value} is published` : `Your ${type.value} was submitted`,
    description: isPublished ? undefined : getWaitingText(),
    icon: 'fas:check',
    color: 'success',
  });
  await navigateTo(`/${typePaths[type.value]}/${slug}`);
};

const isDiscardOpen = ref(false);

const discard = () => {
  isDiscardOpen.value = false;
  upload.value = undefined;
};

const detailsForm = useTemplateRef('detailsForm');

onBeforeRouteLeave(() => {
  // Without the form there is nothing to submit or discard, for example after a logout
  if (!upload.value || !detailsForm.value) return true;

  detailsForm.value.warn();
  return false;
});

useEventListener('beforeunload', (event) => {
  if (upload.value) event.preventDefault();
});
</script>
<template>
  <AppDashboardPanel :title="upload ? `Upload a ${type}` : 'Upload'">
    <AppLoadError v-if="error" title="Could not load this page" @retry="refresh()" />
    <LazyPageStudioUploadDetailsForm
      v-else-if="upload"
      ref="detailsForm"
      :key="upload.id"
      :upload="upload"
      :tags="tags"
      :own-authors="ownAuthors"
      :is-reviewed="isReviewed"
      @created="onCreated"
      @restart="isDiscardOpen = true"
    />
    <UEmpty v-else-if="pause.message && !isTeam" icon="fas:circle-pause" title="Uploads are paused" :description="pause.message" />
    <template v-else>
      <UAlert v-if="pause.message" color="warning" variant="soft" icon="fas:circle-pause" title="Uploads are paused" description="Only administrators can currently submit uploads." />
      <PageStudioUploadFilePicker v-model:type="type" @uploaded="upload = $event" />
    </template>

    <AppConfirmModal v-model:open="isDiscardOpen" title="Discard this upload?" description="Your details will be lost." confirm-label="Discard" @confirm="discard" />
  </AppDashboardPanel>
</template>
