<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { useGitHubAccount } from '~/composables/useGitHubAccount';
import { useGitHubImport } from '~/composables/useGitHubImport';
import type { ResourceUpload } from '~/composables/useResourceUpload';

const emit = defineEmits<{ uploaded: [upload: ResourceUpload] }>();

/** Nothing else can be uploaded in the meantime */
const isBusy = defineModel<boolean>('busy', { required: true });

const ability = useAbility();
const { data: github } = useGitHubAccount();
const { send, reset, isImporting, error, choice, picked, isWaitingForChoice } = useGitHubImport();

/** Administrators can also import what belongs to others */
const canImport = computed(() => Boolean(github.value?.account) || ability.can('manage', 'resource'));

const url = ref('');

watch(url, reset);
watch(isImporting, (value) => {
  isBusy.value = value;
});

const submit = async () => {
  if (isImporting.value || isWaitingForChoice.value || !url.value.trim()) return;

  const upload = await send<ResourceUpload>('/upload/github', { url: url.value });
  if (upload) emit('uploaded', upload);
};
</script>
<template>
  <UPageCard v-if="github?.isAvailable" icon="fab:github" title="Import from GitHub">
    <PageStudioGithubConnectHint v-if="!canImport" />

    <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
      <UFormField label="Repository" description="The latest release is imported, including its version number, release notes and README.">
        <div class="flex flex-wrap gap-2">
          <UInput v-model="url" placeholder="https://github.com/owner/name" size="lg" :disabled="isImporting" class="min-w-0 flex-1 basis-60" />
          <UButton type="submit" label="Import" icon="fas:download" variant="solid" size="lg" :loading="isImporting" :disabled="!url.trim() || isWaitingForChoice" />
        </div>
      </UFormField>

      <PageStudioGithubChoice v-if="choice" v-model="picked" :choice="choice" :disabled="isImporting" />

      <p v-if="isImporting" class="text-sm text-muted" role="status">Downloading the latest release. This can take up to a minute.</p>
      <UAlert v-if="error" color="error" variant="soft" icon="fas:triangle-exclamation" title="This release could not be imported" :description="error" role="alert" />
    </form>
  </UPageCard>
</template>
