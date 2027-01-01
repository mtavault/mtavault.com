<script lang="ts" setup>
import { formatFileSize } from '~/utils/format';
import { showFirstError } from '~/utils/form-error';
import type { ResourceUpload, UploadAuthor } from '~/composables/useResourceUpload';
import { toDay, isValidReleaseDate, validateResourceForm, getAuthorBody, toSongForm, type ResourceForm } from '~/utils/resource-form';
import { useUserSession } from '~/composables/useUserSession';
import { rulesLink } from '~/utils/links';
import { getYoutubeId } from '~/utils/youtube';
import { suggestModelIds } from '~/utils/game/model-name';

const props = defineProps<{ upload: ResourceUpload; tags: string[]; ownAuthors: UploadAuthor[]; isReviewed: boolean }>();
const emit = defineEmits<{ created: [slug: string, isPublished: boolean]; restart: [] }>();

const { $api } = useNuxtApp();
const { user } = useUserSession();
const toast = useToast();

const { type, suggestion, source } = props.upload;

const hasAuthorName = props.ownAuthors.length > 0;
const isOwn = (author: UploadAuthor) => props.ownAuthors.some((own) => own.id === author.id);

/** Admins often upload what others made, so only the names from the file are filled in for them */
const getAuthors = () => {
  if (!props.isReviewed || !hasAuthorName || suggestion.authors.some(isOwn)) return suggestion.authors;

  return [...props.ownAuthors.slice(0, 1), ...suggestion.authors];
};

const today = toDay(new Date());

const form = ref<ResourceForm>({
  name: suggestion.name,
  createdAt: today,
  description: suggestion.description ?? '',
  content: suggestion.content ?? '',
  video: suggestion.videoID ? `https://youtu.be/${suggestion.videoID}` : '',
  thumbnail: null,
  gallery: [],
  gamemode: suggestion.gamemode,
  difficulty: undefined,
  song: type === 'map' ? toSongForm(suggestion.song) : undefined,
  resourceType: suggestion.resourceType,
  variants: suggestModelIds(props.upload.modelPaths ?? [], props.upload.models ?? []),
  tags: [],
  isDownloadable: true,
  isPrivate: false,
  hasCommentsEnabled: true,
});
const authors = ref<UploadAuthor[]>(getAuthors());
const ownName = ref<string>(props.isReviewed && !hasAuthorName ? (user.value?.displayName ?? '') : '');
/** Only admins can turn it off, everyone else has to wait for the approval anyway */
const isPublishedNow = ref(!props.isReviewed);
const hasRights = ref(false);
const isSending = ref(false);
const isUploading = ref(false);

const contents = computed(() => {
  const { objects, models } = props.upload;
  if (objects !== undefined) return `${objects.toLocaleString('en-US')} objects`;

  return models?.slice(0, 3).join(', ');
});
const fileInfo = computed(() => [formatFileSize(props.upload.size), contents.value].filter(Boolean).join(' • '));

const sourceInfo = [source?.version && `v${source.version}`, source?.license && `License: ${source.license}`].filter(Boolean).join(' • ');

/** Admins can also upload what others made */
const getAuthorError = () => {
  const hasOwnName = Boolean(ownName.value.trim());
  if (!authors.value.length && !hasOwnName) return { name: hasAuthorName || !props.isReviewed ? 'authors' : 'ownName', message: 'Add at least one author' };

  if (!props.isReviewed) return;

  if (!hasAuthorName && !hasOwnName) return { name: 'ownName', message: 'Your author name is required' };

  if (hasAuthorName && !authors.value.some(isOwn)) return { name: 'authors', message: `One of the authors must be you: ${props.ownAuthors.map((author) => author.name).join(' or ')}` };
};

const validate = () => {
  const errors = validateResourceForm(form.value, type);

  if (!isValidReleaseDate(form.value.createdAt)) errors.push({ name: 'createdAt', message: 'Select today or an earlier date' });

  const authorError = getAuthorError();
  if (authorError) errors.push(authorError);

  if (!hasRights.value) errors.push({ name: 'hasRights', message: 'Please confirm that you have permission to share this upload' });

  return errors;
};

const submitLabel = computed(() => (isPublishedNow.value ? 'Publish' : 'Submit'));
const statusText = computed(() => {
  if (props.upload.isTrusted) return 'Published immediately if the file check reports no issues';

  if (props.isReviewed) return 'A review is required before publication';

  return isPublishedNow.value ? 'Published immediately without a review' : 'Hidden until it is approved';
});

const getReleaseBody = () => {
  if (props.isReviewed) return {};

  // Without a date, it gets the exact time and stays above older uploads of the same day
  return { isPublished: isPublishedNow.value, createdAt: form.value.createdAt === today ? undefined : form.value.createdAt };
};

const bar = useTemplateRef('bar');

/** Points at the bar when someone tries to leave */
const warn = () => bar.value?.warn();

defineExpose({ warn });

const submit = async () => {
  isSending.value = true;

  const { video, createdAt: _, ...fields } = form.value;
  const body = {
    ...fields,
    videoID: getYoutubeId(video) ?? null,
    ...getAuthorBody(authors.value),
    ...getReleaseBody(),
    ownName: ownName.value,
  };

  try {
    const { slug, isPublished } = await $api<{ slug: string; isPublished: boolean }>(`/upload/${props.upload.id}`, { method: 'POST', body });
    emit('created', slug, isPublished);
  } catch (err: any) {
    toast.add({ title: `Could not create your ${type}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSending.value = false;
  }
};
</script>
<template>
  <div class="flex flex-col gap-4">
    <UPageCard>
      <div class="flex items-center gap-4">
        <UIcon name="fas:file-zipper" class="size-8 shrink-0 text-primary" />
        <div class="min-w-0 flex-1">
          <p class="font-semibold wrap-anywhere text-highlighted">{{ upload.fileName }}</p>
          <p class="text-sm text-muted">{{ fileInfo }}</p>
          <p v-if="source" class="text-sm wrap-anywhere text-muted">
            <ULink raw :to="source.url" target="_blank" class="underline underline-offset-4">{{ source.repository }}</ULink>
            {{ sourceInfo }}
          </p>
        </div>
        <UButton label="Change file" color="neutral" :disabled="isSending" class="shrink-0" @click="emit('restart')" />
      </div>
    </UPageCard>

    <UAlert
      v-if="source && !source.license"
      color="warning"
      variant="soft"
      icon="fas:scale-balanced"
      title="This repository has no license"
      description="Without a license, others are generally not permitted to modify or share your files. You can add one on GitHub."
    />

    <UAlert
      v-if="type === 'resource'"
      color="neutral"
      variant="soft"
      icon="fas:key"
      title="Check your files for passwords"
      description="Everyone who can download your resource can read its files, and their contents are also shown on the website. Please remove passwords, webhook addresses and API keys before you publish it."
    />

    <!-- Only while typing. A message that comes or goes when a field is left would move the page while something is clicked. -->
    <!-- The browser would show its own message for a wrong date -->
    <UForm novalidate :state="form" :validate="validate" :validate-on="['input']" class="flex flex-col gap-4" @submit="submit" @error="showFirstError">
      <PageStudioFormFields
        v-model="form"
        :has-no-meta="upload.hasMeta === false"
        :type="type"
        v-model:uploading="isUploading"
        :tags="tags"
        :resource-id="upload.id"
        :upload-url="`/upload/${upload.id}`"
        is-new
      >
        <template #authors>
          <div v-if="!hasAuthorName" class="flex flex-col gap-2">
            <UFormField label="Your author name" name="ownName" :required="isReviewed" description="The name under which you release your work. It will be linked to your account.">
              <UInput v-model="ownName" :maxlength="50" size="lg" class="w-full" />
            </UFormField>
            <p class="flex flex-wrap items-center gap-2 text-sm text-muted">
              Do you already have uploads on mtavault?
              <!-- In a new tab, leaving the page would discard the upload -->
              <UButton to="/studio/authors" target="_blank" icon="fas:user-pen" label="Request author name" color="neutral" size="xs" class="rounded-full px-2.5" />
            </p>
          </div>

          <UFormField :label="hasAuthorName ? 'Authors' : 'Other authors'" name="authors" :required="hasAuthorName" description="All contributors to this upload.">
            <PageStudioFormAuthorSelect v-model="authors" />
          </UFormField>
        </template>

        <template v-if="!isReviewed" #admin>
          <USwitch v-model="isPublishedNow" label="Publish immediately" description="If disabled, the upload remains hidden until it is approved on the Uploads page of the admin panel." />

          <PageStudioFormReleaseDateField v-model="form.createdAt" />
        </template>
      </PageStudioFormFields>

      <UPageCard>
        <UFormField name="hasRights">
          <UCheckbox v-model="hasRights" size="lg">
            <template #label>
              I confirm that I created this upload or have permission to share it, and that it complies with the
              <!-- In a new tab, leaving the page would discard the upload -->
              <ULink raw :to="rulesLink.to" target="_blank" class="text-primary underline underline-offset-4">upload rules</ULink>.
            </template>
          </UCheckbox>
        </UFormField>
      </UPageCard>

      <AppFloatingBar ref="bar" open :text="statusText" :warning="`${submitLabel} or discard it first`">
        <UButton label="Discard" color="neutral" variant="ghost" :disabled="isSending" @click="emit('restart')" />
        <UButton type="submit" :label="submitLabel" icon="fas:paper-plane" variant="solid" :disabled="isUploading" :loading="isSending" />
      </AppFloatingBar>
    </UForm>
  </div>
</template>
