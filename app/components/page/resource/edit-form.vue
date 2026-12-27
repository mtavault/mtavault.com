<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import type { UploadAuthor } from '~/composables/useResourceUpload';
import { showFirstError } from '~/utils/form-error';
import { typePaths, type VariantType } from '~/utils/resource';
import type { ResourceForm } from '~/utils/resource-form';

const route = useRoute();
const toast = useToast();
const { $api } = useNuxtApp();
const ability = useAbility();

const { data, refresh } = await useResource(computed(() => route.params.id as string));
if (!data.value?.canEdit) throw createError({ statusCode: 403, statusMessage: 'Not allowed', fatal: true });

const { data: tags } = await useAsyncData('resource-tags', () => $api<string[]>('/resource/tags'), { default: () => [] });

useSeoMeta({ robots: 'noindex' });

const getSaved = (): ResourceForm => ({
  name: data.value.name as string,
  sfu: data.value.sfu as string,
  createdAt: toDay(data.value.createdAt),
  isFeatured: data.value.isFeatured as boolean,
  description: (data.value.description ?? '') as string,
  content: (data.value.content ?? '') as string,
  video: (data.value.videoID ?? '') as string,
  thumbnail: (data.value.thumbnail ?? null) as string | null,
  gamemode: data.value.gamemode as string,
  difficulty: data.value.difficulty as string,
  resourceType: data.value.resourceType as string,
  objectId: data.value.objectId as number,
  // Special tags are only in the list for users who can manage them
  tags: data.value.tags.map((tag: { tagId: string }) => tag.tagId).filter((tag: string) => tags.value.includes(tag)) as string[],
  isDownloadable: data.value.isDownloadable as boolean,
  isPrivate: data.value.isPrivate as boolean,
  hasCommentsEnabled: data.value.hasCommentsEnabled as boolean,
});

const canManage = computed(() => ability.can('manage', data.value.type));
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

const today = toDay(new Date());
const isValidDate = (day?: string) => !!day && day >= MIN_DATE && day <= today;

const validate = () => {
  const errors = validateResourceForm(form.value, data.value.type);
  // Addresses from the old site can look different, they only have to be valid once they are changed
  if (form.value.sfu !== saved.value.sfu && !isValidUrlName(form.value.sfu)) errors.push({ name: 'sfu', message: 'Use lowercase letters, numbers and single dashes between them' });
  // Some old uploads have a broken date, which must not block other changes. A half typed date is empty.
  if (form.value.createdAt !== saved.value.createdAt && !isValidDate(form.value.createdAt)) errors.push({ name: 'createdAt', message: 'Pick a day between 2003 and today' });
  if (hasNewAuthors.value && !authors.value.length) errors.push({ name: 'authors', message: 'Add at least one author' });

  return errors;
};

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
  const newUrlName = changes.value.sfu;
  const newImages = form.value.thumbnail ? 'preview' : 'thumbnail and preview';

  try {
    await $api(`/resource/${data.value.id}`, { method: 'PATCH', body: changes.value });

    // The old address doesn't exist anymore, so the page can't be refreshed
    if (newUrlName) {
      await leave(`/${typePaths[data.value.type as VariantType]}/${newUrlName}/edit`);
    } else {
      await refresh();

      saved.value = getSaved();
      savedAuthors.value = getSavedAuthors();
      reset();
    }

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

onBeforeRouteLeave(() => {
  if (canLeave.value || !isChanged.value) return true;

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
    <UForm novalidate :state="form" :validate="validate" :validate-on="['input']" class="flex flex-col gap-4" @submit="save" @error="showFirstError">
      <UPageCard>
        <div class="flex flex-col gap-6">
          <PageResourceFormFields v-model="form" :type="data.type" v-model:uploading="isUploading" :tags="tags" :resource-id="data.id" :upload-url="`/resource/${data.id}`">
            <template v-if="canManage" #url>
              <UFormField label="URL" name="sfu" description="The last part of the link to this page. Links to the old one stop working." required>
                <UInput v-model="form.sfu" :maxlength="MAX_URL_LENGTH" size="lg" class="w-full" />
              </UFormField>
            </template>

            <template v-if="canEditAuthors" #authors>
              <UFormField label="Authors" name="authors" description="Everyone who worked on it. Authors with an account can edit this page." required>
                <PageCreateAuthorSelect v-model="authors" />
              </UFormField>
            </template>

            <template v-if="canManage" #admin>
              <USwitch v-model="form.isFeatured" label="Featured" description="Shown in the big slider at the top of the start page." />

              <UFormField label="Release date" name="createdAt" description="Shown on the page and used to sort by newest." required>
                <UInput v-model="form.createdAt" type="date" :min="MIN_DATE" :max="today" size="lg" class="w-full sm:w-56" />
              </UFormField>
            </template>
          </PageResourceFormFields>
        </div>
      </UPageCard>

      <AppFloatingBar ref="bar" :open="isChanged" text="You have unsaved changes" warning="Save or discard your changes first">
        <UButton label="Discard" color="neutral" variant="ghost" :disabled="isSaving" @click="reset" />
        <UButton type="submit" label="Save" icon="fas:floppy-disk" variant="solid" :disabled="isUploading" :loading="isSaving" />
      </AppFloatingBar>
    </UForm>

    <PageResourceDeleteCard v-if="canManage" :resource="data" @deleted="leave(`/search?type=${data.type}`)" />
  </div>
</template>
