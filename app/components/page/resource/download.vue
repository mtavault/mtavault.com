<script lang="ts" setup>
import { formatFileSize } from '~/utils/format';

type Version = { number: string; size?: number; createdAt: string; isLatest: boolean };

const props = defineProps<{ resource: any }>();

const toast = useToast();
const { downloadFile, error: downloadError, downloading, progress } = useFileDownload();

const versions = computed<Version[]>(() => [...(props.resource.versions ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
const selectedVersion = ref(versions.value.find((version) => version.isLatest) ?? versions.value[0]);

const isAvailable = computed(() => props.resource.isDownloadable && selectedVersion.value);

const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const joinInfo = (...parts: (string | undefined | 0)[]) => parts.filter(Boolean).join(' • ');

const downloadInfo = computed(() => {
  // Stays at 0 if the size of the file is unknown
  if (downloading.value && progress.value) return `${progress.value}%`;

  const { number, size } = selectedVersion.value!;
  return joinInfo(`v${number}`, size && formatFileSize(size));
});

const download = async () => {
  try {
    await downloadFile(props.resource.id, props.resource.fileName, selectedVersion.value?.number);
  } catch (err) {
    toast.add({
      color: 'error',
      title: 'Download Failed',
      description: downloadError.value || 'Unknown Error',
      icon: 'fas:user-robot-xmarks',
    });
  }
};
</script>
<template>
  <div v-if="isAvailable" class="relative flex items-stretch overflow-hidden rounded-lg bg-primary text-white shadow-lg shadow-primary/20">
    <span v-if="downloading" class="pointer-events-none absolute inset-y-0 left-0 z-10 bg-white/20 transition-[width]" :style="{ width: `${progress}%` }" aria-hidden="true" />

    <UButton icon="fas:download" variant="solid" size="xxl" class="min-w-0 flex-1 rounded-none focus-visible:-outline-offset-4 focus-visible:outline-white" :loading="downloading" @click="download">
      <span class="flex min-w-0 flex-col items-start leading-tight">
        <span class="font-bold">{{ downloading ? 'Downloading' : 'Download' }}</span>
        <span class="text-xs tabular-nums opacity-80">{{ downloadInfo }}</span>
      </span>
    </UButton>

    <template v-if="versions.length > 1">
      <span class="my-3 w-px shrink-0 bg-white/25" />

      <USelectMenu
        v-model="selectedVersion"
        :items="versions"
        :search-input="false"
        :content="{ align: 'end' }"
        :disabled="downloading"
        variant="none"
        aria-label="Choose a version"
        title="Choose a version"
        class="w-12 shrink-0 rounded-none hover:bg-primary-600 focus-visible:bg-primary-600 data-[state=open]:bg-primary-600"
        :ui="{ content: 'w-60', trailing: 'inset-x-0 justify-center p-0', trailingIcon: 'size-3.5 text-white' }"
      >
        <!-- The button already shows the selected version -->
        <span class="sr-only">v{{ selectedVersion?.number }}</span>

        <template #item-label="{ item }">
          <span class="flex items-center gap-2 font-medium">
            v{{ item.number }}
            <span v-if="item.isLatest" class="rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary-300">Latest</span>
          </span>
        </template>
        <template #item-description="{ item }">
          <span class="text-xs">{{ joinInfo(item.size && formatFileSize(item.size), formatDate(item.createdAt)) }}</span>
        </template>
      </USelectMenu>
    </template>
  </div>

  <div v-else class="flex items-center justify-center gap-2.5 rounded-lg bg-elevated px-5 py-3.5 text-sm text-muted ring ring-default">
    <UIcon name="fas:ban" class="size-4 shrink-0" />
    Download not available
  </div>
</template>
