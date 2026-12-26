<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { useDiscordLogin } from '~/composables/useDiscordLogin';
import type { ResourceUpload, UploadAuthor } from '~/composables/useResourceUpload';
import { typePaths, type VariantType } from '~/utils/resource';

useSeoMeta({
  title: 'Upload',
  description: 'Share your Multi Theft Auto maps, resources and models with the community on mtavault.',
});

const { $api } = useNuxtApp();
const { loggedIn } = useUserSession();
const ability = useAbility();
const toast = useToast();
const login = useDiscordLogin();

const [{ data: tags }, { data: ownAuthors, error, refresh }] = await Promise.all([
  useAsyncData('resource-tags', () => $api<string[]>('/resource/tags'), { default: () => [] }),
  useAsyncData('own-authors', () => (loggedIn.value ? $api<UploadAuthor[]>('/author/me') : Promise.resolve([])), { default: () => [] }),
]);

const type = ref<VariantType>('map');
const upload = ref<ResourceUpload>();
const isReviewed = computed(() => !ability.can('manage', type.value));

const onCreated = async (slug: string) => {
  upload.value = undefined;
  // The next upload needs the new author name
  clearNuxtData('own-authors');

  toast.add({
    title: isReviewed.value ? `Your ${type.value} was submitted` : `Your ${type.value} is published`,
    description: isReviewed.value ? 'It goes public once our team has approved it.' : undefined,
    icon: 'fas:check',
    color: 'success',
  });
  await navigateTo(`/${typePaths[type.value]}/${slug}`);
};

const restart = () => {
  if (window.confirm('Your details will be lost. Discard this upload?')) upload.value = undefined;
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
  <AppBackdrop />
  <!-- Keeps the floating bar below the header and menus -->
  <UContainer class="isolate max-w-3xl">
    <div class="flex flex-col gap-6 md:py-4">
      <header class="flex flex-col gap-1">
        <h1 class="text-3xl! leading-tight font-bold text-highlighted">{{ upload ? `Upload a ${type}` : 'Upload' }}</h1>
        <p class="text-muted">{{ upload ? 'Check the details, we took what we could from your file.' : 'Start with your file, the details come next.' }}</p>
      </header>

      <UEmpty
        v-if="!loggedIn"
        icon="fas:cloud-arrow-up"
        title="Log in to upload"
        description="Your uploads are linked to your account, so you can edit them later."
        :actions="[{ label: 'Login with Discord', icon: 'fab:discord', variant: 'solid', onClick: login }]"
      />
      <UEmpty
        v-else-if="error"
        icon="fas:triangle-exclamation"
        title="Could not load this page"
        description="Something went wrong while loading. Please try again."
        :actions="[{ label: 'Try again', onClick: () => refresh() }]"
      />
      <LazyPageCreateDetailsForm
        v-else-if="upload"
        ref="detailsForm"
        :key="upload.id"
        :upload="upload"
        :tags="tags"
        :own-authors="ownAuthors"
        :is-reviewed="isReviewed"
        @created="onCreated"
        @restart="restart"
      />
      <PageCreateFilePicker v-else v-model:type="type" @uploaded="upload = $event" />
    </div>
  </UContainer>
</template>
