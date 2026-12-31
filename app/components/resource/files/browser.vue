<script lang="ts" setup>
import { sortVersions, type ResourceVersion } from '~/utils/version';
import { findMainFile, findZipFile, type ZipFileEntry } from '~/utils/zip-file';

/** The address of the page contains what is selected, so it can be shared */
const props = defineProps<{ resource: { id: string; versions: ResourceVersion[] } }>();

const route = useRoute();
const { $api } = useNuxtApp();

const getQuery = (name: string) => {
  const value = route.query[name];

  return typeof value === 'string' ? value : undefined;
};

const versions = computed(() => sortVersions(props.resource.versions));
const versionItems = computed(() => versions.value.map(({ number, isLatest }) => ({ label: `Version ${number}${isLatest ? ' (latest)' : ''}`, value: number })));
const version = computed(() => getQuery('version') ?? versions.value.find(({ isLatest }) => isLatest)?.number);

const {
  data: files,
  error,
  refresh,
} = useLazyAsyncData(
  () => `files-${props.resource.id}-${version.value ?? 'latest'}`,
  () => $api<ZipFileEntry[]>(`/resource/${props.resource.id}/files`, { query: { version: version.value } }),
  { server: false },
);

const wantedPath = computed(() => getQuery('file'));
const linkedFile = computed(() => (files.value && wantedPath.value ? findZipFile(files.value, wantedPath.value, getQuery('index')) : undefined));
const isMissing = computed(() => Boolean(files.value && wantedPath.value && !linkedFile.value));
const selected = computed(() => linkedFile.value ?? (files.value && !isMissing.value ? findMainFile(files.value) : undefined));
const line = computed(() => (linkedFile.value && Number(getQuery('line'))) || undefined);

const selectFile = (file: ZipFileEntry) => navigateTo({ query: { version: getQuery('version'), file: file.path, index: file.index } });

/** The same file is often in the other version as well */
const selectVersion = (number: string) => navigateTo({ query: { version: number, file: wantedPath.value } });
</script>
<template>
  <div class="flex flex-col gap-4">
    <USelect v-if="versions.length > 1" :model-value="version" :items="versionItems" icon="fas:clock-rotate-left" aria-label="Version" class="w-full sm:w-64" @update:model-value="selectVersion" />

    <AppLoadError v-if="error" :title="error.data?.message ?? 'Could not load the files'" @retry="refresh()" />

    <p v-else-if="!files" class="flex items-center gap-2 text-sm text-muted">
      <UIcon name="fas:spinner-third" class="size-4 shrink-0 animate-spin" />
      Loading the files…
    </p>

    <UEmpty v-else-if="!files.length" icon="fas:folder-open" title="This version contains no files" />

    <div v-else class="grid gap-4 lg:h-[75dvh] lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div class="overflow-y-auto rounded-lg border border-default bg-(--surface-solid) p-2 [scrollbar-width:thin] [scrollbar-color:var(--ui-border-accented)_transparent] max-lg:max-h-72">
        <ResourceFilesTree :files="files" :selected="selected" @select="selectFile" />
      </div>

      <UEmpty v-if="isMissing" icon="fas:file" title="File not found" :description="`${wantedPath} is not part of this version.`" class="rounded-lg border border-default" />
      <ResourceFilesViewer
        v-else-if="selected && version"
        :key="`${version}-${selected.index}`"
        :resource-id="resource.id"
        :version="version"
        :file="selected"
        :files="files"
        :line="line"
        class="max-lg:h-[70dvh]"
      />
    </div>
  </div>
</template>
