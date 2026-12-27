<script lang="ts" setup>
import { formatDate, formatFileSize } from '~/utils/format';
import { sortVersions, type ResourceVersion } from '~/utils/version';
import { useFileDownload } from '~/composables/useFileDownload';
import { useResource } from '~/composables/useResource';

defineSlots<{ actions?: (props: { version: ResourceVersion }) => any }>();

const route = useRoute();
const { data } = await useResource(computed(() => route.params.id as string));

const { downloadFile, downloading } = useFileDownload();

const versions = computed(() => sortVersions(data.value.versions));
const canDownload = computed(() => data.value.isDownloadable || data.value.canEdit);

const downloadedNumber = ref<string>();

const download = (version: ResourceVersion) => {
  downloadedNumber.value = version.number;
  downloadFile(data.value.id, version.number);
};
</script>
<template>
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
            :loading="downloading && downloadedNumber === version.number"
            :disabled="downloading"
            @click="download(version)"
          />
          <slot name="actions" :version="version" />
        </div>
      </li>
    </ul>
  </UPageCard>
</template>
