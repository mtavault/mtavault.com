<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { useOwnAuthors } from '~/composables/useOwnAuthors';
import type { ResourceUpload } from '~/composables/useResourceUpload';
import { typePaths, type VariantType } from '~/utils/resource';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Upload', robots: 'noindex' });

const { $api } = useNuxtApp();
const ability = useAbility();
const toast = useToast();

const [{ data: tags }, { data: ownAuthors, error, refresh }] = await Promise.all([useAsyncData('resource-tags', () => $api<string[]>('/resource/tags'), { default: () => [] }), useOwnAuthors()]);

const type = ref<VariantType>('map');
const upload = ref<ResourceUpload>();
const isReviewed = computed(() => !ability.can('manage', type.value));

const getWaitingText = () => (isReviewed.value ? 'It goes public once our team has approved it.' : 'You can approve it on the Uploads page of the admin area.');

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
    <LazyPageCreateDetailsForm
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
    <PageCreateFilePicker v-else v-model:type="type" @uploaded="upload = $event" />

    <AppConfirmModal v-model:open="isDiscardOpen" title="Discard this upload?" description="Your details will be lost." confirm-label="Discard" @confirm="discard" />
  </AppDashboardPanel>
</template>
