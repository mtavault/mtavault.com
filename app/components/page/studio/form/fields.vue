<script lang="ts" setup>
import { difficultyColors, difficultyLabels, gamemodeLabels, getCategoryText, scriptTypeLabels, type VariantType } from '~/utils/resource';
import { MAX_GALLERY_IMAGES, MAX_NAME_LENGTH, MAX_SUMMARY_LENGTH, MAX_TAGS, getFieldName, type PhotoSource, type ResourceForm } from '~/utils/resource-form';
import { getYoutubeId } from '~/utils/youtube';

type Section = 'description' | 'media' | 'tags' | 'song' | 'settings' | 'admin';

const slots = defineSlots<{ authors?: () => any; admin?: () => any; /** Below the preview */ aside?: () => any }>();
const props = defineProps<{
  type: VariantType;
  tags: string[];
  resourceId: string;
  /** Where images are sent to, without the last part */
  uploadUrl: string;
  /** For the preview */
  authorNames: string[];
  /** What the closed section for admins shows */
  adminSummary?: string;
  /** Names of the fields that are empty or wrong */
  invalidFields: string[];
  /** Names of the fields that still have what was found in the upload */
  foundFields?: string[];
  isImported?: boolean;
  isNew?: boolean;
  /** Without a meta.xml, a resource can only be "Other" */
  hasNoMeta?: boolean;
}>();

const form = defineModel<ResourceForm>({ required: true });
/** The form must not be sent before all images have arrived */
const isUploading = defineModel<boolean>('uploading', { default: false });
/** While the first image is taken from the 3D view */
const isCapturing = defineModel<boolean>('capturing', { default: false });
const isThumbnailUploading = ref(false);
const isGalleryUploading = ref(false);

watchEffect(() => {
  isUploading.value = isThumbnailUploading.value || isGalleryUploading.value;
});

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const gamemodes = toOptions(gamemodeLabels);
const difficulties = toOptions(difficultyLabels).map((option) => ({ ...option, dot: difficultyColors[option.value as keyof typeof difficultyColors].dot }));
const scriptTypes = computed(() => toOptions(props.hasNoMeta ? { misc: scriptTypeLabels.misc } : scriptTypeLabels));

const videoID = computed(() => getYoutubeId(form.value.video));
/** Scripts have no 3D view */
const photoSource = computed<PhotoSource | undefined>(() => (props.type === 'resource' ? undefined : { type: props.type, url: props.uploadUrl }));

const getMark = (field: string) => ({ isMissing: props.invalidFields.includes(field), isFound: props.foundFields?.includes(field) ?? false, isImported: props.isImported });

const openSections = ref<Record<Section, boolean>>({ description: false, media: false, tags: false, song: false, settings: false, admin: false });
/** Where the fields are that can be hidden. All others are always visible. */
const fieldSections: Record<string, Section> = { content: 'description', video: 'media', tags: 'tags', song: 'song', sfu: 'admin', createdAt: 'admin' };

const toCount = (count: number, name: string) => `${count} ${name}${count === 1 ? '' : 's'}`;

const summaries = computed(() => {
  const { description, content, video, gallery, tags, song, isPrivate, isDownloadable, hasCommentsEnabled } = form.value;
  const media = [video.trim() && '1 video', gallery.length && toCount(gallery.length, 'image')].filter(Boolean);
  const allowed = [isDownloadable && 'downloads', hasCommentsEnabled && 'comments'].filter(Boolean);
  const songName = [song?.artist, song?.title].filter(Boolean).join(' - ');

  return {
    description: description.trim() || (content.trim() ? 'Added' : `Tell others about your ${props.type}`),
    media: media.join(', ') || 'None yet',
    tags: tags.join(', ') || 'None yet',
    song: songName ? `${songName}${song?.isConfirmed ? '' : ' (detected automatically, please check)'}` : 'None yet',
    settings: `${isPrivate ? 'Private' : 'Public'}, ${allowed.length ? `${allowed.join(' and ')} allowed` : 'no downloads and comments'}`,
  };
});

const root = useTemplateRef<HTMLElement>('root');
const thumbnailField = useTemplateRef('thumbnailField');

/** Opens the section of the field first, if it is in one */
const goTo = async (name = '') => {
  const field = getFieldName(name);
  const section = fieldSections[field];
  if (section) openSections.value[section] = true;

  // The fields are disabled until the form is done with its event
  await nextTick();
  await new Promise(requestAnimationFrame);

  const element = root.value?.querySelector<HTMLElement>(`[data-field="${field}"]`);
  // An empty field first, only one of several ids can be missing
  const input = element?.querySelector<HTMLElement>('input:placeholder-shown') ?? element?.querySelector<HTMLElement>('input, button');
  input?.focus({ preventScroll: true });
  (input ?? element)?.scrollIntoView({ block: 'center' });
};

defineExpose({ goTo, takeFirstImage: async () => (await thumbnailField.value?.takeFirstImage()) ?? null });
</script>
<template>
  <!-- The sidebar of the studio takes space as well, so the width of the page doesn't tell if two columns fit -->
  <div ref="root" class="@container">
    <div class="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="flex min-w-0 flex-col gap-4">
        <UPageCard :title="slots.authors ? 'Name and author' : 'What is it called?'">
          <div class="flex flex-col gap-6">
            <UFormField label="Name" name="name" data-field="name">
              <template #hint><PageStudioFormFieldMark v-bind="getMark('name')" /></template>
              <UInput v-model="form.name" :maxlength="MAX_NAME_LENGTH" size="lg" class="w-full" />
            </UFormField>

            <slot name="authors" />
          </div>
        </UPageCard>

        <UPageCard v-if="type !== 'model' || form.variants?.length" :title="type === 'model' ? 'What does it replace?' : `What kind of ${type} is it?`">
          <div class="flex flex-col gap-6">
            <template v-if="type === 'map'">
              <UFormField label="Gamemode" name="gamemode" data-field="gamemode">
                <template #hint><PageStudioFormFieldMark v-bind="getMark('gamemode')" /></template>
                <PageStudioFormChoice v-model="form.gamemode" :items="gamemodes" />
              </UFormField>

              <UFormField label="Difficulty" name="difficulty" data-field="difficulty">
                <template #hint><PageStudioFormFieldMark v-bind="getMark('difficulty')" /></template>
                <PageStudioFormChoice v-model="form.difficulty" :items="difficulties" />
              </UFormField>
            </template>

            <UFormField
              v-else-if="type === 'resource'"
              label="Kind"
              name="resourceType"
              data-field="resourceType"
              :help="hasNoMeta ? 'Gamemodes and tools need a meta.xml, which is not in your zip.' : undefined"
            >
              <template #hint><PageStudioFormFieldMark v-bind="getMark('resourceType')" /></template>
              <PageStudioFormChoice v-model="form.resourceType" :items="scriptTypes" />
            </UFormField>

            <div v-else data-field="variants"><PageStudioFormReplacedModels v-model="form.variants!" /></div>
          </div>
        </UPageCard>

        <!-- Long summaries would make the card wider than a phone -->
        <UPageCard
          :ui="{ container: 'min-w-0' }"
          :title="isNew ? 'Optional' : 'More details'"
          :description="isNew ? `Helps others find your ${type}. You can add this at any time.` : `Helps others find your ${type}.`"
        >
          <div class="min-w-0">
            <PageStudioFormOptionalSection v-model:open="openSections.description" title="Description" :summary="summaries.description">
              <UFormField label="Summary" name="description" :description="`A short sentence about your ${type}`" :hint="`${form.description.length} / ${MAX_SUMMARY_LENGTH}`">
                <UInput v-model="form.description" :maxlength="MAX_SUMMARY_LENGTH" size="lg" class="w-full" />
              </UFormField>

              <UFormField label="Description" name="content" data-field="content">
                <PageStudioFormDescriptionEditor v-model="form.content" :image-url="`${uploadUrl}/images`" />
              </UFormField>
            </PageStudioFormOptionalSection>

            <PageStudioFormOptionalSection v-model:open="openSections.media" title="Video and more images" :summary="summaries.media">
              <UFormField label="YouTube video" name="video" data-field="video">
                <UInput v-model="form.video" icon="fab:youtube" placeholder="https://www.youtube.com/watch?v=..." size="lg" class="w-full" />
              </UFormField>

              <UFormField label="Gallery" name="gallery" help="JPG, PNG or WebP, up to 10 MB each. 16:9 fits best." :hint="`${form.gallery.length} / ${MAX_GALLERY_IMAGES}`">
                <!-- Its images are stored in the same way as the thumbnail -->
                <PageStudioFormGalleryField
                  v-model="form.gallery"
                  v-model:thumbnail="form.thumbnail"
                  v-model:uploading="isGalleryUploading"
                  :resource-id="resourceId"
                  :upload-url="`${uploadUrl}/thumbnail`"
                  :photo-source="photoSource"
                />
              </UFormField>
            </PageStudioFormOptionalSection>

            <PageStudioFormOptionalSection v-model:open="openSections.tags" title="Tags" :summary="summaries.tags">
              <UFormField label="Tags" name="tags" data-field="tags" :hint="`${form.tags.length} / ${MAX_TAGS}`">
                <PageStudioFormTagSelect v-model="form.tags" :tags="tags" />
              </UFormField>
            </PageStudioFormOptionalSection>

            <PageStudioFormOptionalSection v-if="form.song" v-model:open="openSections.song" title="Song" :summary="summaries.song">
              <div data-field="song"><PageStudioFormSongFields v-model="form.song" :is-new="isNew" /></div>
            </PageStudioFormOptionalSection>

            <PageStudioFormOptionalSection v-model:open="openSections.settings" title="Settings" :summary="summaries.settings">
              <USwitch v-model="form.isDownloadable" label="Allow downloads" />

              <USwitch v-model="form.hasCommentsEnabled" label="Allow comments" />

              <USwitch v-model="form.isPrivate" label="Private" :description="`Your ${type} remains accessible to its authors and administrators.`" />
            </PageStudioFormOptionalSection>

            <PageStudioFormOptionalSection v-if="slots.admin" v-model:open="openSections.admin" title="Administration" :summary="adminSummary ?? ''">
              <slot name="admin" />
            </PageStudioFormOptionalSection>
          </div>
        </UPageCard>
      </div>

      <div class="flex min-w-0 flex-col gap-4">
        <!-- The last card stays in view next to the form, which is longer -->
        <UPageCard :class="{ '@3xl:sticky @3xl:top-0': !slots.aside }">
          <div data-field="thumbnail" class="flex flex-col gap-3">
            <p class="text-sm text-muted">This is how others will see it</p>
            <PageStudioFormThumbnailField
              ref="thumbnailField"
              v-model="form.thumbnail"
              v-model:uploading="isThumbnailUploading"
              v-model:capturing="isCapturing"
              :resource-id="resourceId"
              :upload-url="`${uploadUrl}/thumbnail`"
              :video-id="videoID"
              :photo-source="photoSource"
              :is-new="isNew"
            >
              <PageStudioFormPreviewText :name="form.name" :authors="authorNames" :details="getCategoryText(form)" />
            </PageStudioFormThumbnailField>
          </div>
        </UPageCard>

        <div v-if="slots.aside" class="@3xl:sticky @3xl:top-0"><slot name="aside" /></div>
      </div>
    </div>
  </div>
</template>
