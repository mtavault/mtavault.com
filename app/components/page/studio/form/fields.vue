<script lang="ts" setup>
import { scriptTypeLabels, gamemodeLabels, difficultyLabels, type VariantType } from '~/utils/resource';
import { MAX_GALLERY_IMAGES, MAX_NAME_LENGTH, MAX_SUMMARY_LENGTH, MAX_TAGS, type PhotoSource, type ResourceForm } from '~/utils/resource-form';
import { getYoutubeId } from '~/utils/youtube';

defineSlots<{ authors?: () => any; admin?: () => any }>();
const props = defineProps<{
  type: VariantType;
  tags: string[];
  resourceId: string;
  /** Where images are sent to, without the last part */
  uploadUrl: string;
  /** Models get a thumbnail from their 3D view when they are uploaded */
  isNew?: boolean;
  /** Without a meta.xml, a resource can only be "Other" */
  hasNoMeta?: boolean;
}>();

const form = defineModel<ResourceForm>({ required: true });
/** The form must not be sent before all images have arrived */
const isUploading = defineModel<boolean>('uploading', { default: false });
const isThumbnailUploading = ref(false);
const isGalleryUploading = ref(false);

watchEffect(() => {
  isUploading.value = isThumbnailUploading.value || isGalleryUploading.value;
});

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const gamemodes = toOptions(gamemodeLabels);
const difficulties = toOptions(difficultyLabels);
const scriptTypeItems = computed(() => toOptions(props.hasNoMeta ? { misc: scriptTypeLabels.misc } : scriptTypeLabels));

const videoID = computed(() => getYoutubeId(form.value.video));
/** Scripts have no 3D view */
const photoSource = computed<PhotoSource | undefined>(() => (props.type === 'resource' ? undefined : { type: props.type, url: props.uploadUrl }));
</script>
<template>
  <!-- The sidebar of the studio takes space as well, so the width of the page doesn't tell if two columns fit -->
  <div class="@container">
    <div class="grid items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="flex min-w-0 flex-col gap-4">
        <UPageCard icon="fas:pen" title="General">
          <div class="flex flex-col gap-6">
            <UFormField label="Name" name="name" required>
              <UInput v-model="form.name" :maxlength="MAX_NAME_LENGTH" size="lg" class="w-full" />
            </UFormField>

            <slot name="authors" />

            <UFormField label="Summary" name="description" description="A short sentence about the resource" :hint="`${form.description.length} / ${MAX_SUMMARY_LENGTH}`">
              <UInput v-model="form.description" :maxlength="MAX_SUMMARY_LENGTH" size="lg" class="w-full" />
            </UFormField>

            <UFormField label="Description" name="content">
              <PageStudioFormDescriptionEditor v-model="form.content" :image-url="`${uploadUrl}/images`" />
            </UFormField>
          </div>
        </UPageCard>

        <UPageCard icon="fas:shapes" title="Category">
          <div class="flex flex-col gap-6">
            <div v-if="type === 'map'" class="grid gap-6 sm:grid-cols-2">
              <UFormField label="Gamemode" name="gamemode" required>
                <USelect v-model="form.gamemode" :items="gamemodes" placeholder="Select a gamemode" size="lg" class="w-full" />
              </UFormField>

              <UFormField label="Difficulty" name="difficulty" required>
                <USelect v-model="form.difficulty" :items="difficulties" placeholder="Select a difficulty" size="lg" class="w-full" />
              </UFormField>
            </div>

            <UFormField v-else-if="type === 'resource'" label="Kind" name="resourceType" :help="hasNoMeta ? 'Gamemodes and tools need a meta.xml, which is not in your zip.' : undefined" required>
              <USelect v-model="form.resourceType" :items="scriptTypeItems" placeholder="Select what it is" size="lg" class="w-full" />
            </UFormField>

            <PageStudioFormReplacedModels v-else-if="form.variants?.length" v-model="form.variants" />

            <PageStudioFormSongFields v-if="form.song" v-model="form.song" :is-new="isNew" />

            <UFormField label="Tags" name="tags" :hint="`${form.tags.length} / ${MAX_TAGS}`">
              <PageStudioFormTagSelect v-model="form.tags" :tags="tags" />
            </UFormField>
          </div>
        </UPageCard>
      </div>

      <div class="flex min-w-0 flex-col gap-4">
        <UPageCard icon="fas:image" title="Media">
          <div class="flex flex-col gap-6">
            <UFormField label="Thumbnail" name="thumbnail">
              <PageStudioFormThumbnailField
                v-model="form.thumbnail"
                v-model:uploading="isThumbnailUploading"
                :resource-id="resourceId"
                :upload-url="`${uploadUrl}/thumbnail`"
                :video-id="videoID"
                :photo-source="photoSource"
                :capture-model="isNew"
              />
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

            <UFormField label="YouTube video" name="video">
              <UInput v-model="form.video" icon="fab:youtube" placeholder="https://www.youtube.com/watch?v=..." size="lg" class="w-full" />
            </UFormField>
          </div>
        </UPageCard>

        <UPageCard icon="fas:sliders" title="Settings">
          <div class="flex flex-col gap-6">
            <USwitch v-model="form.isDownloadable" label="Allow downloads" />

            <USwitch v-model="form.hasCommentsEnabled" label="Allow comments" />

            <USwitch v-model="form.isPrivate" label="Private" description="The resource remains accessible to its authors and administrators." />
          </div>
        </UPageCard>

        <UPageCard v-if="$slots.admin" icon="fas:shield-halved" title="Admin">
          <div class="flex flex-col gap-6">
            <slot name="admin" />
          </div>
        </UPageCard>
      </div>
    </div>
  </div>
</template>
