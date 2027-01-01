<script lang="ts" setup>
import { useFileDate } from '~/composables/useFileDate';
import { formatDate, formatFileSize } from '~/utils/format';
import type { ResourceUpload, SubmittedUpload, UploadAuthor } from '~/composables/useResourceUpload';
import { toDay, isValidReleaseDate, validateResourceForm, getAuthorBody, getFieldName, toSongForm, type ResourceForm } from '~/utils/resource-form';
import { getCategoryText, typeIcons, type VariantType } from '~/utils/resource';
import { useUserSession } from '~/composables/useUserSession';
import { rulesLink } from '~/utils/links';
import { getYoutubeId } from '~/utils/youtube';
import { suggestModelIds } from '~/utils/game/model-name';

type Step = { label: string; field: string; isDone: boolean; isLoading?: boolean };

const props = defineProps<{
  upload: ResourceUpload;
  tags: string[];
  ownAuthors: UploadAuthor[];
  isReviewed: boolean;
  /** What the file could be instead */
  otherTypes: VariantType[];
}>();
const emit = defineEmits<{ created: [upload: SubmittedUpload]; restart: []; changeType: [type: VariantType] }>();

const { $api } = useNuxtApp();
const { user } = useUserSession();
const toast = useToast();

const { type, suggestion, source } = props.upload;
const uploadUrl = `/upload/${props.upload.id}`;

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
/** Only for admins, nobody else can choose the release date */
const fileDate = props.isReviewed ? undefined : useFileDate(uploadUrl);
const hasRights = ref(false);
const isSending = ref(false);

/** The form must not be sent before all images have arrived */
const isUploading = ref(false);
const isCapturing = ref(false);

const fields = useTemplateRef('fields');
/** Taken when the form is sent, and kept in case it has to be sent again */
let firstImage: string | null = null;

/** An own image always wins, and a video is better than a picture of the 3D view */
const getThumbnail = async () => {
  if (form.value.thumbnail || videoID.value) return form.value.thumbnail;

  firstImage ??= (await fields.value?.takeFirstImage()) ?? null;

  return firstImage;
};

const videoID = computed(() => getYoutubeId(form.value.video));

const contents = computed(() => {
  const { objects, models } = props.upload;
  if (objects !== undefined) return `${objects.toLocaleString('en-US')} objects`;

  return models?.slice(0, 3).join(', ');
});
const fileInfo = computed(() => [formatFileSize(props.upload.size), contents.value].filter(Boolean).join(' • '));

const sourceInfo = [source?.version && `v${source.version}`, source?.license && `License: ${source.license}`].filter(Boolean).join(' • ');

const typeItems = props.otherTypes.map((other) => ({ label: `It is a ${other}`, icon: typeIcons[other], onSelect: () => emit('changeType', other) }));

/** Admins can also upload what others made */
const getAuthorError = () => {
  const hasOwnName = Boolean(ownName.value.trim());
  if (!authors.value.length && !hasOwnName) return { name: hasAuthorName || !props.isReviewed ? 'authors' : 'ownName', message: 'Add at least one author' };

  if (!props.isReviewed) return;

  if (!hasAuthorName && !hasOwnName) return { name: 'ownName', message: 'Your author name is required' };

  if (hasAuthorName && !authors.value.some(isOwn)) return { name: 'authors', message: `One of the authors must be you: ${props.ownAuthors.map((author) => author.name).join(' or ')}` };
};

const getDetailErrors = () => {
  const errors = validateResourceForm(form.value, type);

  if (!isValidReleaseDate(form.value.createdAt)) errors.push({ name: 'createdAt', message: 'Select today or an earlier date' });

  const authorError = getAuthorError();
  if (authorError) errors.push(authorError);

  return errors;
};

const validate = () => {
  const errors = getDetailErrors();
  if (!hasRights.value) errors.push({ name: 'hasRights', message: 'Please confirm that you have permission to share this upload' });

  return errors;
};

const errors = computed(() => getDetailErrors().map(({ name, message }) => ({ field: getFieldName(name), message })));
const isMissing = (field: string) => errors.value.some((error) => error.field === field);

const requiredSteps = computed(() => {
  const toStep = (field: string, label: string, missingLabel: string): Step => ({ field, label: isMissing(field) ? missingLabel : label, isDone: !isMissing(field) });

  const getNameStep = () => {
    if (isMissing('name')) return toStep('name', '', 'Enter a name');

    if (isMissing('ownName')) return toStep('ownName', '', 'Enter your author name');

    return toStep('authors', 'Name and author', authors.value.length ? 'Add yourself as an author' : 'Add an author');
  };

  const steps = [getNameStep()];

  if (type === 'map') steps.push(toStep('gamemode', 'Gamemode', 'Choose a gamemode'), toStep('difficulty', 'Difficulty', 'Choose a difficulty'));
  if (type === 'resource') steps.push(toStep('resourceType', 'Kind', 'Choose a kind'));
  if (form.value.variants?.length) steps.push(toStep('variants', 'Replaced models', 'Enter which models it replaces'));

  return steps;
});

/** Optional details are only mentioned if something is wrong with them */
const optionalFields = ['content', 'video', 'tags', 'song', 'createdAt'];
const mistakes = computed<Step[]>(() => errors.value.filter(({ field }) => optionalFields.includes(field)).map(({ field, message }) => ({ field, label: message, isDone: false })));

const imageStep = computed<Step>(() => {
  const step = { field: 'thumbnail', isDone: Boolean(form.value.thumbnail || videoID.value), isLoading: isCapturing.value };

  if (step.isLoading) return { ...step, label: 'Taking an image from the 3D view' };

  if (!step.isDone && type !== 'resource') return { ...step, isDone: true, label: 'Image, taken when you submit' };

  if (!form.value.thumbnail && videoID.value) return { ...step, label: 'Image, taken from the video' };

  return { ...step, label: step.isDone ? 'Image' : 'Image (optional)' };
});

const steps = computed(() => [...requiredSteps.value, ...mistakes.value, imageStep.value]);
const missingCount = computed(() => [...requiredSteps.value, ...mistakes.value].filter((step) => !step.isDone).length);

const heading = computed(() => {
  if (!missingCount.value) return `Your ${type} is ready`;

  return missingCount.value === 1 ? 'Only one thing is missing' : `${missingCount.value} things are missing`;
});

const isReady = computed(() => !missingCount.value && hasRights.value && !isUploading.value);
const submitLabel = computed(() => {
  if (missingCount.value) return missingCount.value === 1 ? 'One detail is missing' : `${missingCount.value} details are missing`;

  if (!hasRights.value) return 'Please confirm the line above';

  if (isCapturing.value) return 'Taking an image...';

  if (isUploading.value) return 'Waiting for the image...';

  return isPublishedNow.value ? `Publish ${type}` : `Submit ${type}`;
});
const statusText = computed(() => {
  if (props.upload.isTrusted) return 'It goes online immediately if the file check reports no issues.';

  if (props.isReviewed) return 'It goes online once an administrator has approved it.';

  return isPublishedNow.value ? 'It goes online immediately, without a review.' : 'It stays hidden until it is approved.';
});

const authorNames = computed(() => [ownName.value.trim(), ...authors.value.map(({ name }) => name)].filter(Boolean));
const foundFields = computed(() => {
  const names = suggestion.authors.map(({ name }) => name);
  const fields = (['name', 'gamemode', 'resourceType'] as const).filter((field) => suggestion[field] && form.value[field] === suggestion[field]) as string[];

  return names.length && authors.value.map(({ name }) => name).join() === names.join() ? [...fields, 'authors'] : fields;
});

const getReleaseSummary = () => {
  const { createdAt = today } = form.value;
  const publication = isPublishedNow.value ? 'Published immediately' : 'Hidden until it is approved';
  if (createdAt !== today) return `${publication}, released on ${formatDate(createdAt)}`;

  return fileDate?.value && fileDate.value < today ? `${publication}, the files are from ${formatDate(fileDate.value)}` : publication;
};

const getReleaseBody = () => {
  if (props.isReviewed) return {};

  // Without a date, it gets the exact time and stays above older uploads of the same day
  return { isPublished: isPublishedNow.value, createdAt: form.value.createdAt === today ? undefined : form.value.createdAt };
};

let isUnmounted = false;
onBeforeUnmount(() => {
  isUnmounted = true;
});

const submit = async () => {
  if (!isReady.value || isSending.value) return;

  isSending.value = true;

  const thumbnail = await getThumbnail();
  // Discarded while the image was taken
  if (isUnmounted) return;

  const { video, createdAt: _, ...data } = form.value;
  const body = {
    ...data,
    thumbnail,
    videoID: videoID.value ?? null,
    ...getAuthorBody(authors.value),
    ...getReleaseBody(),
    ownName: ownName.value,
  };

  try {
    const { slug, isPublished } = await $api<{ slug: string; isPublished: boolean }>(uploadUrl, { method: 'POST', body });

    emit('created', {
      id: props.upload.id,
      type,
      slug,
      name: data.name.trim(),
      authors: authorNames.value,
      details: getCategoryText(data),
      thumbnail,
      hasDescription: Boolean(data.content.trim() || video.trim()),
      isPublished,
      isPrivate: data.isPrivate,
      isReviewed: props.isReviewed,
    });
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
      <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"><UIcon :name="typeIcons[type]" class="size-5" /></span>
        <div class="min-w-0 flex-1 basis-52">
          <p class="font-semibold text-highlighted">This is a {{ type }}</p>
          <p class="text-sm wrap-anywhere text-muted">{{ upload.fileName }} • {{ fileInfo }}</p>
          <p v-if="source" class="text-sm wrap-anywhere text-muted">
            <ULink raw :to="source.url" target="_blank" class="underline underline-offset-4">{{ source.repository }}</ULink>
            {{ sourceInfo }}
          </p>
        </div>
        <div class="flex gap-2">
          <!-- Only if the file could be something else -->
          <UDropdownMenu v-if="typeItems.length" :items="typeItems">
            <UButton :label="`Not a ${type}?`" color="neutral" :disabled="isSending" />
          </UDropdownMenu>
          <UButton label="Change file" color="neutral" :disabled="isSending" @click="emit('restart')" />
        </div>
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

    <div class="my-2">
      <h2 class="text-3xl! leading-tight font-bold text-highlighted">{{ heading }}</h2>
      <p class="mt-1 text-muted">We filled in the rest from your {{ source ? 'repository' : 'file' }}. Please check that it is correct.</p>
    </div>

    <!-- Only while typing. A message that comes or goes when a field is left would move the page while something is clicked. -->
    <!-- The browser would show its own message for a wrong date -->
    <UForm novalidate :state="form" :validate="validate" :validate-on="['input']" @submit="submit" @error="fields?.goTo($event.errors[0]?.name)">
      <PageStudioFormFields
        ref="fields"
        v-model="form"
        v-model:uploading="isUploading"
        v-model:capturing="isCapturing"
        :type="type"
        :tags="tags"
        :resource-id="upload.id"
        :upload-url="uploadUrl"
        :author-names="authorNames"
        :admin-summary="getReleaseSummary()"
        :invalid-fields="errors.map(({ field }) => field)"
        :found-fields="foundFields"
        :is-imported="Boolean(source)"
        :has-no-meta="upload.hasMeta === false"
        is-new
      >
        <template #authors>
          <div v-if="!hasAuthorName" class="flex flex-col gap-2">
            <UFormField label="Your author name" name="ownName" data-field="ownName" description="The name under which you release your work. It will be linked to your account.">
              <template #hint><PageStudioFormFieldMark :is-missing="isMissing('ownName')" :is-found="false" /></template>
              <UInput v-model="ownName" :maxlength="50" size="lg" class="w-full" />
            </UFormField>
            <p class="flex flex-wrap items-center gap-2 text-sm text-muted">
              Do you already have uploads on mtavault?
              <!-- In a new tab, leaving the page would discard the upload -->
              <UButton to="/studio/authors" target="_blank" icon="fas:user-pen" label="Request author name" color="neutral" size="xs" class="rounded-full px-2.5" />
            </p>
          </div>

          <UFormField :label="hasAuthorName ? 'Made by' : 'Other authors'" name="authors" data-field="authors" help="Add everyone who contributed.">
            <template #hint><PageStudioFormFieldMark :is-missing="isMissing('authors')" :is-found="foundFields.includes('authors')" :is-imported="Boolean(source)" /></template>
            <PageStudioFormAuthorSelect v-model="authors" />
          </UFormField>
        </template>

        <template v-if="!isReviewed" #admin>
          <USwitch v-model="isPublishedNow" label="Publish immediately" description="If disabled, the upload remains hidden until it is approved on the Uploads page of the admin panel." />

          <div data-field="createdAt"><PageStudioFormReleaseDateField v-model="form.createdAt" :file-date="fileDate" /></div>
        </template>

        <template #aside>
          <UPageCard title="Ready to submit?">
            <div class="flex flex-col gap-4">
              <ul class="flex flex-col gap-3 text-sm">
                <li v-for="step in steps" :key="`${step.field} ${step.label}`" class="flex items-center gap-2.5">
                  <PageStudioUploadStepMark :is-done="step.isDone" :is-loading="step.isLoading" />
                  <span v-if="step.isDone || step.isLoading" class="text-muted">{{ step.label }}</span>
                  <button v-else type="button" class="text-left font-medium underline-offset-4 outline-primary hover:underline focus-visible:outline-2" @click="fields?.goTo(step.field)">
                    {{ step.label }}
                  </button>
                </li>
              </ul>

              <UFormField name="hasRights" data-field="hasRights" class="border-t border-default pt-4">
                <UCheckbox v-model="hasRights" size="lg">
                  <template #label>
                    I made this or may share it, and it follows the
                    <!-- In a new tab, leaving the page would discard the upload -->
                    <ULink raw :to="rulesLink.to" target="_blank" class="text-primary underline underline-offset-4">upload rules</ULink>.
                  </template>
                </UCheckbox>
              </UFormField>

              <!-- Can always be used, it leads to what is missing -->
              <UButton type="submit" :label="submitLabel" :color="isReady ? 'primary' : 'neutral'" :variant="isReady ? 'solid' : undefined" size="lg" block :loading="isSending" />

              <p class="text-sm text-muted">{{ statusText }}</p>
            </div>
          </UPageCard>
        </template>
      </PageStudioFormFields>
    </UForm>
  </div>
</template>
