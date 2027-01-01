<script lang="ts" setup>
import { useFilesLink } from '~/composables/useFilesLink';
import type { ModelSource } from '~/composables/useModelFiles';
import { countLines, prepareCode } from '~/utils/code';
import { formatCount, formatFileSize } from '~/utils/format';
import { getFileKind, isModelFile, type ZipFileEntry } from '~/utils/zip-file';

/** The other types load their files themselves */
type FileContent = { imageUrl?: string; text?: string; reason?: 'compiled' | 'binary' | 'large' };

const props = defineProps<{
  resourceId: string;
  version: string;
  file: ZipFileEntry;
  /** The textures of a model are in other files */
  files: ZipFileEntry[];
  line?: number;
}>();

const REASONS = {
  compiled: { title: 'Compiled script', description: 'This script was compiled or protected, so its code cannot be read.' },
  binary: { title: 'No preview available', description: 'This type of file cannot be shown here.' },
  large: { title: 'File too large', description: 'This file is too large to be shown here.' },
};

/** Larger ones would take too long to load */
const MAX_FILE_SIZE = 64 * 1024 * 1024;

const { $api } = useNuxtApp();
const { downloading, download } = useFileDownload();
const { copy, copied } = useClipboard({ legacy: true });

const kind = computed(() => getFileKind(props.file.path));
const link = useFilesLink(() => ({ source: `/resource/${props.resourceId}`, version: props.version }));
const getFileUrl = () => link.getFileUrl({ index: String(props.file.index) });
const loadFile = (file = props.file) => link.loadFile({ index: String(file.index) });

const loadContent = async (): Promise<FileContent> => {
  if (kind.value === 'image') return { imageUrl: await getFileUrl() };
  if (kind.value !== 'text') return {};

  return $api<FileContent>(`/resource/${props.resourceId}/files/text`, { query: { version: props.version, index: props.file.index } });
};

const { data: content, error, status, refresh } = useLazyAsyncData(() => `file-${props.resourceId}-${props.version}-${props.file.index}`, loadContent, { server: false });

const code = computed(() => (content.value?.text === undefined ? undefined : prepareCode(content.value.text)));
const details = computed(() => [formatFileSize(props.file.size), code.value && formatCount(countLines(code.value), 'line')].filter(Boolean).join(' • '));

const modelSource = computed<ModelSource>(() => {
  // Another file can have the same name
  const files = props.files.filter((file) => isModelFile(file.path) && (file === props.file || file.path !== props.file.path));

  return {
    files,
    path: props.file.path,
    loadFile: (path) => loadFile(files.find((file) => file.path === path)),
  };
});

const hasFailed = ref(false);

const problem = computed(() => {
  if (hasFailed.value) return { title: 'Could not show this file', description: 'The file is damaged.' };
  if (kind.value !== 'text' && props.file.size > MAX_FILE_SIZE) return REASONS.large;

  return content.value?.reason && REASONS[content.value.reason];
});
</script>
<template>
  <div class="flex min-w-0 flex-col overflow-hidden rounded-lg border border-default bg-(--surface-solid)">
    <div class="flex min-h-12 items-center gap-3 border-b border-default bg-elevated py-1.5 pr-2 pl-4">
      <p class="min-w-0 flex-1 truncate text-sm font-medium text-highlighted" :title="file.path">{{ file.path }}</p>
      <span class="shrink-0 text-xs text-muted tabular-nums">{{ details }}</span>
      <UButton
        v-if="code"
        :icon="copied ? 'fas:check' : 'fas:copy'"
        :aria-label="copied ? 'Copied' : 'Copy'"
        :title="copied ? 'Copied' : 'Copy'"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="copy(content!.text!)"
      />
      <UButton
        v-if="file.canDownload"
        :loading="downloading"
        icon="fas:download"
        aria-label="Download this file"
        title="Download this file"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="download(getFileUrl)"
      />
    </div>

    <AppLoadError v-if="error" title="Could not load this file" class="flex-1" @retry="refresh()" />

    <UEmpty v-else-if="problem" icon="fas:eye-slash" :title="problem.title" :description="problem.description" class="flex-1" />

    <div v-else-if="kind === 'image'" class="flex min-h-0 flex-1 items-center justify-center p-4">
      <img v-if="content?.imageUrl" :src="content.imageUrl" :alt="file.path" class="max-h-full max-w-full object-contain" @error="hasFailed = true" />
    </div>

    <ResourceFilesTextures v-else-if="kind === 'texture'" :load-file="loadFile" :path="file.path" class="min-h-0 flex-1" />

    <div v-else-if="kind === 'model'" class="flex min-h-0 flex-1 items-center justify-center p-4">
      <LazyModelViewer :source="modelSource" class="max-h-full" @empty="hasFailed = true" />
    </div>

    <ResourceFilesCode v-else-if="code" :code="code" :path="file.path" :line="line" class="min-h-0 flex-1" />

    <UEmpty v-else-if="status === 'success'" icon="fas:file" title="This file is empty" class="flex-1" />

    <p v-else class="flex flex-1 items-center justify-center gap-2 p-8 text-sm text-muted">
      <UIcon name="fas:spinner-third" class="size-4 shrink-0 animate-spin" />
      Loading the file…
    </p>
  </div>
</template>
