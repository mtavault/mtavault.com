<script lang="ts" setup>
import type { ModelSource } from '~/composables/useModelFiles';
import { countLines, prepareCode } from '~/utils/code';
import { formatCount, formatFileSize } from '~/utils/format';
import { getFileKind, isModelFile, type ZipFileEntry } from '~/utils/zip-file';

type TextContent = { text?: string; reason?: 'compiled' | 'binary' | 'large' };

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
const config = useRuntimeConfig();
const { copy, copied } = useClipboard({ legacy: true });

const kind = computed(() => getFileKind(props.file.path));
const getUrl = (file: ZipFileEntry, type: 'text' | 'content') =>
  // Browsers keep the files for a day, the checksum changes the address if the file does
  `/resource/${props.resourceId}/files/${type}?version=${encodeURIComponent(props.version)}&index=${file.index}&checksum=${file.checksum}`;
const contentUrl = computed(() => getUrl(props.file, 'content'));

const {
  data: content,
  error,
  status,
  refresh,
} = useLazyAsyncData(
  () => `file-${props.resourceId}-${props.version}-${props.file.index}`,
  () => (kind.value === 'text' ? $api<TextContent>(getUrl(props.file, 'text')) : Promise.resolve<TextContent>({})),
  { server: false },
);

const code = computed(() => (content.value?.text === undefined ? undefined : prepareCode(content.value.text)));
const details = computed(() => [formatFileSize(props.file.size), code.value && formatCount(countLines(code.value), 'line')].filter(Boolean).join(' • '));

const modelSource = computed<ModelSource>(() => {
  // Another file can have the same name
  const files = props.files.filter((file) => isModelFile(file.path) && (file === props.file || file.path !== props.file.path));

  return {
    files,
    path: props.file.path,
    getUrl: (path) =>
      getUrl(
        files.find((file) => file.path === path)!,
        'content',
      ),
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
        :to="`${config.public.api}${contentUrl}`"
        external
        rel="nofollow"
        icon="fas:download"
        aria-label="Download this file"
        title="Download this file"
        color="neutral"
        variant="ghost"
        size="sm"
      />
    </div>

    <AppLoadError v-if="error" title="Could not load this file" class="flex-1" @retry="refresh()" />

    <UEmpty v-else-if="problem" icon="fas:eye-slash" :title="problem.title" :description="problem.description" class="flex-1" />

    <div v-else-if="kind === 'image'" class="flex min-h-0 flex-1 items-center justify-center p-4">
      <img :src="`${config.public.api}${contentUrl}`" :alt="file.path" class="max-h-full max-w-full object-contain" @error="hasFailed = true" />
    </div>

    <ResourceFilesTextures v-else-if="kind === 'texture'" :url="contentUrl" :path="file.path" class="min-h-0 flex-1" />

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
