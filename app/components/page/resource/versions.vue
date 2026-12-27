<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { formatDate, formatFileSize } from '~/utils/format';
import { sortVersions, type ResourceVersion } from '~/utils/version';

const route = useRoute();
const ability = useAbility();
const toast = useToast();
const { $api } = useNuxtApp();

const { data, refresh } = await useResource(computed(() => route.params.id as string));

const { downloadFile, downloading } = useFileDownload();

const versions = computed(() => sortVersions(data.value.versions));
const canDownload = computed(() => data.value.isDownloadable || data.value.canEdit);

const isUploadOpen = ref(false);
const isNotesOpen = ref(false);
const isDeleteOpen = ref(false);
const isSaving = ref(false);
/** The one that is being downloaded or changed */
const selected = ref<ResourceVersion>();
const notes = ref('');

const download = (version: ResourceVersion) => {
  selected.value = version;
  downloadFile(data.value.id, data.value.fileName, version.number);
};

/** Returns false if it didn't work */
const change = async (version: ResourceVersion, title: string, options: { method: 'PATCH' | 'DELETE'; body?: Record<string, unknown> }) => {
  isSaving.value = true;

  try {
    await $api(`/resource/${data.value.id}/versions/${version.number}`, options);
    await refresh();
    toast.add({ title, icon: 'fas:check', color: 'success' });

    return true;
  } catch (err: any) {
    toast.add({ title: `Could not change version ${version.number}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });

    return false;
  } finally {
    isSaving.value = false;
  }
};

const makeLatest = (version: ResourceVersion) => change(version, `Version ${version.number} is the latest one now`, { method: 'PATCH', body: { isLatest: true } });

/** The API reads the file of the latest version again, even if it already was the latest one */
const rescan = (version: ResourceVersion) => change(version, 'The file was scanned again', { method: 'PATCH', body: { isLatest: true } });

const saveNotes = async () => {
  if (!selected.value || isSaving.value) return;

  if (await change(selected.value, 'Changes saved', { method: 'PATCH', body: { description: notes.value } })) isNotesOpen.value = false;
};

const remove = async () => {
  if (!selected.value) return;

  if (await change(selected.value, `Version ${selected.value.number} was deleted`, { method: 'DELETE' })) isDeleteOpen.value = false;
};

const openNotes = (version: ResourceVersion) => {
  selected.value = version;
  notes.value = version.description ?? '';
  isNotesOpen.value = true;
};

const openDelete = (version: ResourceVersion) => {
  selected.value = version;
  isDeleteOpen.value = true;
};

const getMenuItems = (version: ResourceVersion) => {
  const items = [{ label: 'Edit description', icon: 'fas:pen', onSelect: () => openNotes(version) }];
  const canManage = ability.can('manage', data.value.type);

  if (version.isLatest) {
    if (canManage) items.push({ label: 'Rescan file', icon: 'fas:arrows-rotate', onSelect: () => rescan(version) });

    return items;
  }

  items.push({ label: 'Set as latest', icon: 'fas:arrow-up', onSelect: () => makeLatest(version) });
  if (!canManage) return items;

  return [...items, { label: 'Delete', icon: 'fas:trash', color: 'error' as const, onSelect: () => openDelete(version) }];
};
</script>
<template>
  <div class="flex flex-col gap-4">
    <UButton v-if="data.canEdit" label="Upload new version" icon="fas:cloud-arrow-up" variant="solid" class="self-start" @click="isUploadOpen = true" />

    <UPageCard>
      <ul class="flex flex-col divide-y divide-default">
        <li v-for="version in versions" :key="version.number" class="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="font-semibold wrap-anywhere text-highlighted">v{{ version.number }}</span>
              <UBadge v-if="version.isLatest" label="Latest" variant="soft" size="sm" class="rounded-full px-2" />
              <span class="text-xs text-muted">
                <time :datetime="version.createdAt">{{ formatDate(version.createdAt) }}</time>
                <template v-if="version.size"> • {{ formatFileSize(version.size) }}</template>
              </span>
            </div>
            <p v-if="version.description" class="text-sm wrap-anywhere whitespace-pre-line">{{ version.description }}</p>
          </div>

          <div class="flex shrink-0 gap-1">
            <UButton
              v-if="canDownload"
              icon="fas:download"
              color="neutral"
              variant="ghost"
              title="Download"
              :aria-label="`Download version ${version.number}`"
              :loading="downloading && selected?.number === version.number"
              :disabled="downloading"
              @click="download(version)"
            />
            <UDropdownMenu v-if="data.canEdit" :items="getMenuItems(version)" :content="{ align: 'end' }">
              <UButton icon="fas:ellipsis" color="neutral" variant="ghost" :aria-label="`Options for version ${version.number}`" :disabled="isSaving" />
            </UDropdownMenu>
          </div>
        </li>
      </ul>
    </UPageCard>

    <template v-if="data.canEdit">
      <PageResourceVersionUpload v-model:open="isUploadOpen" :resource="data" @uploaded="refresh()" />

      <UModal v-model:open="isNotesOpen" :title="`What changed in version ${selected?.number}?`" :dismissible="!isSaving" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
        <template #body>
          <UTextarea v-model="notes" :maxlength="MAX_VERSION_NOTES" :rows="5" autofocus aria-label="What changed" class="w-full" />
        </template>
        <template #footer>
          <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isSaving" @click="isNotesOpen = false" />
          <UButton label="Save" variant="solid" :loading="isSaving" @click="saveNotes" />
        </template>
      </UModal>

      <UModal
        v-model:open="isDeleteOpen"
        :title="`Delete version ${selected?.number}?`"
        description="This action cannot be undone."
        :dismissible="!isSaving"
        :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
      >
        <template #footer>
          <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isSaving" @click="isDeleteOpen = false" />
          <UButton label="Delete" color="error" variant="solid" :loading="isSaving" @click="remove" />
        </template>
      </UModal>
    </template>
  </div>
</template>
