<script lang="ts" setup>
import type { SubmittedUpload } from '~/composables/useResourceUpload';
import { typePaths } from '~/utils/resource';

const props = defineProps<{ upload: SubmittedUpload }>();
const emit = defineEmits<{ restart: [] }>();

const { id, type, slug, name, isPublished, isPrivate, isReviewed } = props.upload;

const getOnlineText = () => {
  if (isPrivate) return 'It is private, so only its authors and administrators can see it.';

  return isPublished ? 'Everyone can find it now.' : 'Everyone can find it. Until then, only its authors and administrators can see it.';
};

const steps = [
  { title: 'Submitted', text: 'Your file was read without problems.', isDone: true },
  ...(isPublished
    ? []
    : [{ title: 'Review', text: isReviewed ? `An administrator looks at your ${type} before it goes online.` : 'It can be approved on the Uploads page of the admin panel.', isDone: false }]),
  { title: 'Online', text: getOnlineText(), isDone: isPublished },
];

const root = useTemplateRef('root');

// The button to submit is further down than this page is long
onMounted(() => root.value?.scrollIntoView());
</script>
<template>
  <div ref="root" class="mx-auto flex w-full max-w-4xl scroll-mt-8 flex-col gap-6">
    <div role="status">
      <h2 class="text-3xl! leading-tight font-bold wrap-anywhere text-highlighted">{{ name }} {{ isPublished ? 'is online' : 'was submitted' }}</h2>
      <p class="mt-1 text-muted">{{ isPublished ? 'Thank you for sharing your work.' : 'You can close this page. Here is what happens next.' }}</p>
    </div>

    <div class="grid items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <UPageCard>
        <div class="flex flex-col gap-3">
          <!-- Images of videos are larger than their frame -->
          <div class="aspect-video overflow-hidden rounded-lg">
            <ResourceThumbnail
              :resource="{ id, thumbnail: upload.thumbnail, thumbnailUrl: upload.thumbnail && `/${id}/content/${upload.thumbnail}` }"
              :width="500"
              alt=""
              class="size-full object-cover"
            />
          </div>
          <PageStudioFormPreviewText :name="name" :authors="upload.authors" :details="upload.details" />
        </div>
      </UPageCard>

      <UPageCard>
        <ol class="flex flex-col gap-5">
          <li v-for="step in steps" :key="step.title" class="flex gap-3">
            <PageStudioUploadStepMark :is-done="step.isDone" />
            <div>
              <p class="font-semibold text-highlighted">{{ step.title }}</p>
              <p class="text-sm text-muted">{{ step.text }}</p>
            </div>
          </li>
        </ol>
      </UPageCard>
    </div>

    <div class="flex flex-wrap gap-2">
      <UButton :to="`/${typePaths[type]}/${slug}`" :label="`View your ${type}`" variant="solid" size="lg" />
      <UButton :to="`/studio/content/${id}`" :label="upload.hasDescription ? 'Edit the details' : 'Add a description or video'" color="neutral" size="lg" />
      <UButton label="Upload another" color="neutral" size="lg" @click="emit('restart')" />
    </div>
  </div>
</template>
