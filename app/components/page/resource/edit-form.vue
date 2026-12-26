<script lang="ts" setup>
import type { ResourceForm } from '~/utils/resource-form';

const route = useRoute();
const toast = useToast();
const { $api } = useNuxtApp();

const { data, refresh } = await useResource(computed(() => route.params.id as string));
if (!data.value?.canEdit) throw createError({ statusCode: 403, statusMessage: 'Not allowed', fatal: true });

const { data: tags } = await useAsyncData('resource-tags', () => $api<string[]>('/resource/tags'), { default: () => [] });

useSeoMeta({ robots: 'noindex' });

const getSaved = (): ResourceForm => ({
  name: data.value.name as string,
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
});

const saved = ref(getSaved());
const form = ref(getSaved());
const isSaving = ref(false);
const isUploading = ref(false);

const validate = () => validateResourceForm(form.value, data.value.type);

const videoID = computed(() => getYoutubeId(form.value.video));

// The editor adds an empty line at the end, which is not a change
const normalize = (value: unknown) => JSON.stringify(typeof value === 'string' ? value.trim() : value);

// Only sends what was changed, so authors of the same upload don't overwrite each other
const changes = computed(() => {
  const { video, ...fields } = form.value;
  const entries = Object.entries(fields).filter(([key, value]) => normalize(value) !== normalize(saved.value[key as keyof typeof fields]));
  const body: Record<string, unknown> = Object.fromEntries(entries);

  if (video.trim() !== saved.value.video) body.videoID = videoID.value ?? null;

  return body;
});

const isChanged = computed(() => Object.keys(changes.value).length > 0);

const reset = () => {
  form.value = structuredClone(toRaw(saved.value));
};

const save = async () => {
  if (!isChanged.value) return;

  isSaving.value = true;
  const hasNewVideo = Boolean(changes.value.videoID);
  const newImages = form.value.thumbnail ? 'preview' : 'thumbnail and preview';

  try {
    await $api(`/resource/${data.value.id}`, { method: 'PATCH', body: changes.value });
    await refresh();

    saved.value = getSaved();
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

onBeforeRouteLeave(() => !isChanged.value || window.confirm('Your changes are not saved. Leave anyway?'));

useEventListener('beforeunload', (event) => {
  if (isChanged.value) event.preventDefault();
});
</script>
<template>
  <UPageCard>
    <!-- Only while typing. A message that comes or goes when a field is left would move the button away while it is clicked. -->
    <UForm :state="form" :validate="validate" :validate-on="['input']" class="flex flex-col gap-6" @submit="save">
      <PageResourceFormFields v-model="form" :type="data.type" v-model:uploading="isUploading" :tags="tags" :resource-id="data.id" :upload-url="`/resource/${data.id}`" />

      <div class="flex flex-wrap items-center gap-3 border-t border-default pt-6">
        <UButton type="submit" label="Save changes" icon="fas:floppy-disk" variant="solid" size="lg" :disabled="!isChanged || isUploading" :loading="isSaving" />
        <UButton v-if="isChanged" label="Discard" color="neutral" variant="ghost" size="lg" :disabled="isSaving" @click="reset" />
      </div>
    </UForm>
  </UPageCard>
</template>
