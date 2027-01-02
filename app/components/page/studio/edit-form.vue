<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import type { UploadAuthor } from '~/composables/useResourceUpload';
import { formatDate } from '~/utils/format';
import { MAX_URL_LENGTH, toDay, isValidReleaseDate, isValidUrlName, getAuthorBody, getFieldName, toSongForm, validateResourceForm, type ResourceForm } from '~/utils/resource-form';
import { useFileDate } from '~/composables/useFileDate';
import { useResource } from '~/composables/useResource';
import { useResourceTags } from '~/composables/useResourceTags';
import { sortVersions } from '~/utils/version';
import { getYoutubeId } from '~/utils/youtube';

const route = useRoute();
const toast = useToast();
const { $api } = useNuxtApp();
const ability = useAbility();

const { data, refresh } = await useResource(computed(() => route.params.id as string));

const { data: tags, refresh: refreshTags } = await useResourceTags();

const getSaved = (): ResourceForm => ({
  name: data.value.name as string,
  sfu: data.value.sfu as string,
  createdAt: toDay(data.value.createdAt),
  isFeatured: data.value.isFeatured as boolean,
  description: (data.value.description ?? '') as string,
  content: (data.value.content ?? '') as string,
  video: (data.value.videoID ?? '') as string,
  thumbnail: (data.value.thumbnail ?? null) as string | null,
  gallery: [...(data.value.gallery ?? [])] as string[],
  gamemode: data.value.gamemode as string,
  difficulty: data.value.difficulty as string,
  song: data.value.type === 'map' ? toSongForm(data.value.song) : undefined,
  resourceType: data.value.resourceType as string,
  // Copied, the fields must not change the loaded resource
  variants: data.value.variants?.map((variant: { path: string; objectId: number }) => ({ ...variant })) as ResourceForm['variants'],
  // Special tags are only in the list for users who can manage them
  tags: data.value.tags.map((tag: { tagId: string }) => tag.tagId).filter((tag: string) => tags.value.includes(tag)) as string[],
  isDownloadable: data.value.isDownloadable as boolean,
  isPrivate: data.value.isPrivate as boolean,
  hasCommentsEnabled: data.value.hasCommentsEnabled as boolean,
});

const canManage = computed(() => ability.can('manage', data.value.type));
/** Later versions tell nothing about the release */
const getFirstVersion = () => sortVersions(data.value.versions).at(-1)?.number;
// Only who can manage it can change the date
const fileDate = canManage.value ? useFileDate(`/resource/${data.value.id}`, getFirstVersion()) : undefined;

const canEditAuthors = computed(() => ability.can('manage', 'author'));
const getSavedAuthors = (): UploadAuthor[] => data.value.authors.filter((author: any) => author.id).map(({ id, name }: any) => ({ id, name }));

const saved = ref(getSaved());
const form = ref(getSaved());
const savedAuthors = ref(getSavedAuthors());
const authors = ref(getSavedAuthors());
const isSaving = ref(false);
const isUploading = ref(false);
const canLeave = ref(false);

// The order is not saved, so it doesn't count as a change
const getAuthorKey = (list: UploadAuthor[]) => JSON.stringify(list.map((author) => author.id ?? author.name).sort());
const hasNewAuthors = computed(() => getAuthorKey(authors.value) !== getAuthorKey(savedAuthors.value));

const validate = () => {
  const errors = validateResourceForm(form.value, data.value.type);
  // Addresses from the old site can look different, they only have to be valid once they are changed
  if (form.value.sfu !== saved.value.sfu && !isValidUrlName(form.value.sfu)) errors.push({ name: 'sfu', message: 'Use lowercase letters, numbers and single dashes between them' });
  // Some old uploads have a broken date, which must not block other changes. A half typed date is empty.
  if (form.value.createdAt !== saved.value.createdAt && !isValidReleaseDate(form.value.createdAt)) errors.push({ name: 'createdAt', message: 'Select today or an earlier date' });
  if (hasNewAuthors.value && !authors.value.length) errors.push({ name: 'authors', message: 'Add at least one author' });

  return errors;
};

const authorNames = computed(() => (canEditAuthors.value ? authors.value : (data.value.authors as UploadAuthor[])).map(({ name }) => name));
const invalidFields = computed(() => validate().map(({ name }) => getFieldName(name)));

const adminSummary = computed(() => {
  const { createdAt, isFeatured } = form.value;
  const release = createdAt ? `Released on ${formatDate(createdAt)}` : 'No release date';
  const files = fileDate?.value && createdAt && fileDate.value < createdAt ? `the files are from ${formatDate(fileDate.value)}` : undefined;

  return [release, files, isFeatured && 'featured'].filter(Boolean).join(', ');
});

const videoID = computed(() => getYoutubeId(form.value.video));

// The editor adds an empty line at the end, which is not a change
const normalize = (value: unknown) => JSON.stringify(typeof value === 'string' ? value.trim() : value);

// Only sends what was changed, so authors of the same upload don't overwrite each other
const changes = computed(() => {
  const { video, ...fields } = form.value;
  const entries = Object.entries(fields).filter(([key, value]) => normalize(value) !== normalize(saved.value[key as keyof typeof fields]));
  const body: Record<string, unknown> = Object.fromEntries(entries);

  if (video.trim() !== saved.value.video) body.videoID = videoID.value ?? null;
  if (hasNewAuthors.value) Object.assign(body, getAuthorBody(authors.value));

  return body;
});

const isChanged = computed(() => Object.keys(changes.value).length > 0);

const reset = () => {
  form.value = structuredClone(toRaw(saved.value));
  authors.value = [...savedAuthors.value];
};

/** Only for when there is nothing left to save */
const leave = async (to: string) => {
  canLeave.value = true;
  await navigateTo(to, { replace: true });
};

const save = async () => {
  if (!isChanged.value) return;

  isSaving.value = true;
  const hasNewVideo = Boolean(changes.value.videoID);
  const newImages = form.value.thumbnail ? 'preview' : 'thumbnail and preview';

  try {
    await $api(`/resource/${data.value.id}`, { method: 'PATCH', body: changes.value });

    // New tags are not in the list yet
    await Promise.all([refresh(), refreshTags()]);

    saved.value = getSaved();
    savedAuthors.value = getSavedAuthors();
    reset();

    toast.add({
      title: 'Changes saved',
      description: hasNewVideo ? `The new ${newImages} can take a few minutes.` : undefined,
      icon: 'fas:check',
      color: 'success',
    });
  } catch (err: any) {
    toast.add({ title: 'Could not save your changes', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSaving.value = false;
  }
};

const bar = useTemplateRef('bar');
const fields = useTemplateRef('fields');

onBeforeRouteLeave(() => {
  if (canLeave.value || data.value.isDeleted || !isChanged.value) return true;

  bar.value?.warn();
  return false;
});

useEventListener('beforeunload', (event) => {
  if (isChanged.value) event.preventDefault();
});
</script>
<template>
  <div class="flex flex-col gap-4">
    <!-- Only while typing. A message that comes or goes when a field is left would move the page while something is clicked. -->
    <!-- The browser would also block uploads with a broken old date, so only our own check is used -->
    <UForm novalidate :state="form" :validate="validate" :validate-on="['input']" class="flex flex-col gap-4" @submit="save" @error="fields?.goTo($event.errors[0]?.name)">
      <PageStudioFormFields
        ref="fields"
        v-model="form"
        v-model:uploading="isUploading"
        :type="data.type"
        :tags="tags"
        :resource-id="data.id"
        :upload-url="`/resource/${data.id}`"
        :author-names="authorNames"
        :admin-summary="adminSummary"
        :invalid-fields="invalidFields"
      >
        <template v-if="canEditAuthors" #authors>
          <UFormField label="Made by" name="authors" data-field="authors" help="Add everyone who contributed.">
            <template #hint><PageStudioFormFieldMark :is-missing="invalidFields.includes('authors')" :is-found="false" /></template>
            <PageStudioFormAuthorSelect v-model="authors" />
          </UFormField>
        </template>

        <template v-if="canManage" #admin>
          <UFormField label="URL" name="sfu" data-field="sfu" help="The previous URL redirects to the new one until another upload uses it." required>
            <UInput v-model="form.sfu" :maxlength="MAX_URL_LENGTH" size="lg" class="w-full" />
          </UFormField>

          <div data-field="createdAt"><PageStudioFormReleaseDateField v-model="form.createdAt" :file-date="fileDate" /></div>

          <USwitch v-model="form.isFeatured" label="Featured" />
        </template>
      </PageStudioFormFields>

      <AppFloatingBar ref="bar" :open="isChanged" text="You have unsaved changes" warning="Save or discard your changes first">
        <UButton label="Discard" color="neutral" variant="ghost" :disabled="isSaving" @click="reset" />
        <UButton type="submit" label="Save" icon="fas:floppy-disk" variant="solid" :disabled="isUploading" :loading="isSaving" />
      </AppFloatingBar>
    </UForm>

    <PageStudioDeleteCard v-if="canManage" :resource="data" @deleted="leave(`/search?variant=${data.type}`)" />
  </div>
</template>
