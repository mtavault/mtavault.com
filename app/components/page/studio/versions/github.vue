<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import type { FormError } from '@nuxt/ui';
import { useGitHubAccount } from '~/composables/useGitHubAccount';
import { useGitHubImport } from '~/composables/useGitHubImport';
import { formatDate } from '~/utils/format';
import { MAX_VERSION_NOTES, suggestVersion, validateVersion } from '~/utils/version';

type Release = {
  id: string;
  repository: string;
  name: string;
  url: string;
  publishedAt: string;
  /** Missing if the release has no number, or one that already exists */
  number: string | null;
  notes: string;
  isImported: boolean;
};

const props = defineProps<{ resource: any }>();
const emit = defineEmits<{ imported: [] }>();

const isOpen = defineModel<boolean>('open', { required: true });

const { $api } = useNuxtApp();
const ability = useAbility();
const toast = useToast();
const { data: github } = useGitHubAccount();
const { send, reset, isImporting, error, choice, picked, isWaitingForChoice } = useGitHubImport();

/** Administrators can also import what belongs to others */
const canImport = computed(() => Boolean(github.value?.account) || ability.can('manage', 'resource'));

const savedUrl = computed(() => (props.resource.repository ? `https://github.com/${props.resource.repository.fullName}` : ''));

const url = ref('');
const release = ref<Release>();
const isChecking = ref(false);
const form = ref({ number: '', description: '', hasReadme: false });

/** Without a link, the API finds the saved repository even if it was renamed */
const getLink = () => (url.value.trim() === savedUrl.value ? undefined : url.value.trim());

const check = async () => {
  if (!url.value.trim() || isChecking.value) return;

  reset();
  release.value = undefined;
  isChecking.value = true;

  try {
    const result = await $api<Release>(`/resource/${props.resource.id}/release`, { query: { url: getLink() } });
    release.value = result;
    form.value = { number: result.number ?? suggestVersion(props.resource.versions), description: result.notes, hasReadme: false };
  } catch (err: any) {
    error.value = err?.data?.message ?? 'Please try again.';
  } finally {
    isChecking.value = false;
  }
};

watch(url, () => {
  release.value = undefined;
  reset();
});

watch(isOpen, async (open) => {
  if (!open) return;

  url.value = savedUrl.value;
  // The link has to be there before the check, changing it clears the result
  await nextTick();
  if (canImport.value) await check();
});

const validate = () => {
  const errors: FormError[] = [];
  const message = validateVersion(form.value.number, props.resource.versions);
  if (message) errors.push({ name: 'number', message });

  return errors;
};

const submit = async () => {
  if (!release.value || isImporting.value) return;

  const { number, description, hasReadme } = form.value;
  const result = await send<{ number: string }>(`/resource/${props.resource.id}/release`, { url: getLink(), releaseId: release.value.id, number: number.trim(), description, hasReadme });
  if (!result) return;

  isOpen.value = false;
  toast.add({ title: `Version ${result.number} is online`, icon: 'fas:check', color: 'success' });
  emit('imported');
};
</script>
<template>
  <UModal
    v-model:open="isOpen"
    title="Import from GitHub"
    description="The latest release replaces the current download. Older versions stay available."
    :dismissible="!isImporting"
    :close="!isImporting"
    :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
  >
    <template #body>
      <PageStudioGithubConnectHint v-if="!canImport" />

      <div v-else class="flex flex-col gap-6">
        <form @submit.prevent="check">
          <UFormField label="Repository">
            <div class="flex gap-2">
              <UInput v-model="url" placeholder="https://github.com/owner/name" size="lg" :disabled="isImporting" class="min-w-0 flex-1" />
              <UButton type="submit" label="Check" color="neutral" size="lg" :loading="isChecking" :disabled="!url.trim() || isImporting" />
            </div>
          </UFormField>
        </form>

        <template v-if="release">
          <div class="text-sm">
            <ULink :to="release.url" target="_blank" class="font-semibold wrap-anywhere text-highlighted hover:underline">{{ release.name }}</ULink>
            <p class="text-muted">
              Published on <time :datetime="release.publishedAt">{{ formatDate(release.publishedAt) }}</time>
            </p>
          </div>

          <UAlert v-if="release.isImported" color="success" variant="soft" icon="fas:check" title="The latest release is already imported" />

          <UForm v-else id="import-release" :state="form" :validate="validate" :validate-on="['input']" :disabled="isImporting" class="flex flex-col gap-6" @submit="submit">
            <UFormField label="Version" name="number" required>
              <UInput v-model="form.number" placeholder="1.0.1" size="lg" class="w-full" />
            </UFormField>

            <UFormField label="What changed" name="description">
              <UTextarea v-model="form.description" :maxlength="MAX_VERSION_NOTES" :rows="5" class="w-full" />
            </UFormField>

            <UCheckbox v-model="form.hasReadme" label="Update description from README" description="The current description of this upload will be replaced, including its images." />

            <PageStudioGithubChoice v-if="choice" v-model="picked" :choice="choice" :disabled="isImporting" />

            <p v-if="isImporting" class="text-sm text-muted" role="status">Downloading the release. This can take up to a minute.</p>
          </UForm>
        </template>

        <UAlert v-if="error" color="error" variant="soft" icon="fas:triangle-exclamation" title="This release could not be imported" :description="error" role="alert" />
      </div>
    </template>

    <template #footer>
      <UButton :label="release?.isImported ? 'Close' : 'Cancel'" color="neutral" variant="ghost" :disabled="isImporting" @click="isOpen = false" />
      <UButton v-if="release && !release.isImported" type="submit" form="import-release" label="Import" icon="fas:download" variant="solid" :loading="isImporting" :disabled="isWaitingForChoice" />
    </template>
  </UModal>
</template>
