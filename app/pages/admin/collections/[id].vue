<script lang="ts" setup>
import type { FormError } from '@nuxt/ui';
import { MAX_COLLECTION_ITEMS, type EditableCollection, type EditableItem } from '~/utils/collection';
import { showFirstError } from '~/utils/form-error';
import { isValidUrlName, MAX_URL_LENGTH } from '~/utils/resource-form';

definePageMeta({ layout: 'admin', middleware: 'admin', key: (route) => route.path });

const { $api } = useNuxtApp();
const route = useRoute();
const toast = useToast();

const id = String(route.params.id);
const isNew = id === 'new';

const { data, error, refresh } = await useAsyncData(`admin-collection-${id}`, async () => (isNew ? null : await $api<EditableCollection>(`/collection/manage/${id}`)));

if (error.value) {
  const status = error.value.statusCode ?? 500;

  throw createError({ statusCode: status, statusMessage: status === 404 ? 'Collection not found' : 'Could not load this collection', fatal: true });
}

const getSaved = () => ({
  title: data.value?.title ?? '',
  slug: data.value?.slug ?? '',
  description: data.value?.description ?? '',
  isPublished: data.value?.isPublished ?? false,
  items: (data.value?.items ?? []).map((item): EditableItem => ({ ...item, note: item.note ?? '' })),
});

const saved = ref(getSaved());
const form = ref(getSaved());
const isSaving = ref(false);
const canLeave = ref(false);

const pageTitle = computed(() => (isNew ? 'New Collection' : saved.value.title));
useSeoMeta({ title: pageTitle, robots: 'noindex' });

/** The way the API wants it */
const getBody = ({ title, slug, description, isPublished, items }: typeof form.value) => ({
  title: title.trim(),
  // A new one gets its address from the title
  slug: slug.trim() || undefined,
  description: description.trim(),
  isPublished,
  items: items.map(({ resource, note }) => ({ resourceId: resource.id, note: note.trim() })),
});

const isChanged = computed(() => JSON.stringify(getBody(form.value)) !== JSON.stringify(getBody(saved.value)));
const isFull = computed(() => form.value.items.length >= MAX_COLLECTION_ITEMS);

const validate = () => {
  const errors: FormError[] = [];
  const { title, slug, isPublished, items } = getBody(form.value);

  if (!title) errors.push({ name: 'title', message: 'Enter a title' });
  if ((slug || !isNew) && !isValidUrlName(slug)) errors.push({ name: 'slug', message: 'Use lowercase letters, numbers and single dashes between them' });
  if (isPublished && !items.length) errors.push({ name: 'items', message: 'Add something before you publish the collection' });

  return errors;
};

const reset = () => {
  form.value = getSaved();
};

const save = async () => {
  if (!isChanged.value) return;

  isSaving.value = true;

  try {
    const body = getBody(form.value);

    if (isNew) {
      const created = await $api<{ id: string }>('/collection', { method: 'POST', body });

      canLeave.value = true;
      await navigateTo(`/admin/collections/${created.id}`, { replace: true });
    } else {
      await $api(`/collection/${id}`, { method: 'PATCH', body });
      await refresh();

      saved.value = getSaved();
      reset();
    }

    toast.add({ title: isNew ? 'Collection created' : 'Changes saved', icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not save the collection', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  isSaving.value = false;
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
  <AppDashboardPanel :title="pageTitle">
    <template v-if="!isNew" #actions>
      <UButton :to="`/collections/${saved.slug}`" icon="fas:arrow-up-right-from-square" color="neutral" variant="ghost" :aria-label="saved.isPublished ? 'View page' : 'Preview'">
        <span class="max-sm:hidden">{{ saved.isPublished ? 'View page' : 'Preview' }}</span>
      </UButton>
    </template>

    <UForm novalidate :state="form" :validate="validate" :validate-on="['input']" class="flex flex-col gap-6" @submit="save" @error="showFirstError">
      <UPageCard icon="fas:pen" title="Details">
        <div class="flex flex-col gap-5">
          <UFormField label="Title" name="title" required>
            <UInput v-model="form.title" maxlength="60" placeholder="Best Maps for Beginners" size="lg" class="w-full" />
          </UFormField>

          <UFormField label="Description" name="description" hint="Shown on the card and on the page">
            <UTextarea v-model="form.description" :maxlength="300" :rows="3" size="lg" class="w-full" />
          </UFormField>

          <UFormField label="URL" name="slug" :required="!isNew" :hint="isNew ? 'Made from the title if empty' : 'Links to the old one stop working'">
            <UInput v-model="form.slug" :maxlength="MAX_URL_LENGTH" size="lg" class="w-full" />
          </UFormField>

          <USwitch v-model="form.isPublished" label="Online" description="Only the team can see it while this is off" />
        </div>
      </UPageCard>

      <UPageCard icon="fas:layer-group" title="Picks" :ui="{ container: 'min-w-0' }">
        <div class="flex flex-col gap-4">
          <PageAdminCollectionUploadSearch v-model="form.items" :disabled="isFull" />
          <p v-if="isFull" class="text-sm text-muted">A collection can have up to {{ MAX_COLLECTION_ITEMS }} picks.</p>

          <UFormField name="items">
            <PageAdminCollectionItemList v-if="form.items.length" v-model="form.items" />
            <p v-else class="text-sm text-muted">Nothing picked yet. Search for maps, models or resources above.</p>
          </UFormField>
        </div>
      </UPageCard>

      <AppFloatingBar ref="bar" :open="isChanged" text="You have unsaved changes" warning="Save or discard your changes first">
        <UButton label="Discard" color="neutral" variant="ghost" :disabled="isSaving" @click="reset" />
        <UButton type="submit" :label="isNew ? 'Create' : 'Save'" icon="fas:floppy-disk" variant="solid" :loading="isSaving" />
      </AppFloatingBar>
    </UForm>
  </AppDashboardPanel>
</template>
