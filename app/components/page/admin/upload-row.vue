<script lang="ts" setup>
import { typeLabels, type UploadSummary } from '~/utils/resource';

defineProps<{ upload: UploadSummary; isHidden?: boolean }>();
</script>
<template>
  <div class="flex min-w-0 items-center gap-2.5">
    <div class="aspect-video h-10 shrink-0 overflow-hidden rounded-md">
      <ResourceThumbnail :resource="upload" class="size-full object-cover" width="160" height="90" loading="lazy" alt="" />
    </div>

    <div class="min-w-0 flex-1">
      <div class="flex min-w-0 items-center gap-2">
        <span class="truncate text-sm font-medium text-highlighted" :title="upload.name">{{ upload.name }}</span>
        <UBadge v-if="isHidden" label="Hidden" color="warning" variant="soft" size="sm" class="shrink-0 rounded-full px-2" title="Not visible to visitors because it is private or not approved" />
      </div>
      <p class="truncate text-xs text-muted">{{ typeLabels[upload.type] }} by {{ upload.authors.map((author) => author.name).join(', ') || 'unknown' }}</p>
    </div>

    <slot />
  </div>
</template>
