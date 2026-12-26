<script lang="ts" setup>
const props = defineProps<{ resource: any }>();

const toast = useToast();
const { downloadFile, error: downloadError, downloading } = useFileDownload();

const selectedVersion = ref(props.resource.versions?.find((v) => v.isLatest));

const versions = computed(() => [...(props.resource.versions ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

const downloadInfo = computed(() => {
  const version = selectedVersion.value;
  return [version && `v${version.number}`, version?.size && `${(version.size / (1024 * 1024)).toFixed(2)} MB`].filter(Boolean).join(' • ');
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
  <div class="flex items-stretch gap-2" v-if="resource.isDownloadable && resource.versions.length">
    <UButton @click="download" icon="fas:download" variant="solid" size="xxl" class="flex-1 shadow-lg shadow-primary/20" :loading="downloading">
      <span class="flex flex-col items-start leading-tight">
        <span class="font-bold">Download</span>
        <span class="text-xs opacity-80">{{ downloadInfo }}</span>
      </span>
    </UButton>
    <USelectMenu v-model="selectedVersion" :items="versions" label-key="number" :search-input="false" size="xl" aria-label="Version" v-if="resource.versions.length > 1">
      v{{ selectedVersion?.number }}
      <template #item-label="{ item }"> v{{ item.number }} </template>
    </USelectMenu>
  </div>
</template>
