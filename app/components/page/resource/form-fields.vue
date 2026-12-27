<script lang="ts" setup>
import { scriptTypes, type VariantType } from '~/utils/resource';
import type { ResourceForm } from '~/utils/resource-form';

defineProps<{
  type: VariantType;
  tags: string[];
  resourceId: string;
  /** Where images are sent to, without the last part */
  uploadUrl: string;
  /** Models get a thumbnail from their 3D view when they are uploaded */
  isNew?: boolean;
}>();

const form = defineModel<ResourceForm>({ required: true });
/** The form must not be sent before the thumbnail has arrived */
const isUploading = defineModel<boolean>('uploading', { default: false });

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const gamemodes = toOptions(gamemode);
const difficulties = toOptions(difficulty);
const scriptTypeItems = toOptions(scriptTypes);

const modelName = computed(() => (form.value.objectId ? getModelName(form.value.objectId) : undefined));

const videoID = computed(() => getYoutubeId(form.value.video));
</script>
<template>
  <UFormField label="Name" name="name" required>
    <UInput v-model="form.name" :maxlength="MAX_NAME_LENGTH" size="lg" class="w-full" />
  </UFormField>

  <slot name="url" />

  <slot name="authors" />

  <div v-if="type === 'map'" class="grid gap-6 sm:grid-cols-2">
    <UFormField label="Gamemode" name="gamemode" required>
      <USelect v-model="form.gamemode" :items="gamemodes" placeholder="Select a gamemode" size="lg" class="w-full" />
    </UFormField>

    <UFormField label="Difficulty" name="difficulty" required>
      <USelect v-model="form.difficulty" :items="difficulties" placeholder="Select a difficulty" size="lg" class="w-full" />
    </UFormField>
  </div>

  <UFormField v-else-if="type === 'resource'" label="Kind" name="resourceType" required>
    <USelect v-model="form.resourceType" :items="scriptTypeItems" placeholder="Select what it is" size="lg" class="w-full" />
  </UFormField>

  <UFormField v-else label="Replaced model" name="objectId" description="The id of the vehicle, skin or object it replaces." :help="modelName" required>
    <UInputNumber
      v-model="form.objectId"
      :min="1"
      :max="19999"
      :increment="false"
      :decrement="false"
      :format-options="{ useGrouping: false }"
      placeholder="411"
      size="lg"
      class="w-full"
      :ui="{ base: 'text-left' }"
    />
  </UFormField>

  <UFormField label="YouTube video" name="video" description="Paste a link. It is shown at the top of the page.">
    <UInput v-model="form.video" icon="fab:youtube" placeholder="https://www.youtube.com/watch?v=..." size="lg" class="w-full" />
  </UFormField>

  <UFormField label="Thumbnail" name="thumbnail" description="Shown in lists and at the top of the page. Without one, we use the thumbnail of the video.">
    <PageResourceThumbnailField
      v-model="form.thumbnail"
      v-model:uploading="isUploading"
      :resource-id="resourceId"
      :upload-url="`${uploadUrl}/thumbnail`"
      :video-id="videoID"
      :model-files-url="type === 'model' ? `${uploadUrl}/files` : undefined"
      :capture-model="isNew"
    />
  </UFormField>

  <UFormField label="Summary" name="description" description="One or two sentences, shown below the name." :hint="`${form.description.length} / ${MAX_SUMMARY_LENGTH}`">
    <UInput v-model="form.description" :maxlength="MAX_SUMMARY_LENGTH" size="lg" class="w-full" />
  </UFormField>

  <UFormField label="Description" name="content">
    <PageResourceDescriptionEditor v-model="form.content" :image-url="`${uploadUrl}/images`" />
  </UFormField>

  <UFormField label="Tags" name="tags" :hint="`${form.tags.length} / ${MAX_TAGS}`">
    <UInputMenu v-model="form.tags" :items="tags" multiple placeholder="Search tags..." size="lg" class="w-full" />
  </UFormField>

  <USwitch v-model="form.isDownloadable" label="Allow downloads" description="Without this, the page stays visible but nobody can download the file." />

  <USwitch v-model="form.hasCommentsEnabled" label="Allow comments" description="Without this, existing comments are hidden too." />

  <USwitch v-model="form.isPrivate" label="Private" description="Only the authors can open it. For everyone else it disappears from the search and from your profile." />

  <slot name="admin" />
</template>
