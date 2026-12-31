<script lang="ts" setup>
import { typeIcons, type VariantType } from '~/utils/resource';
import type { ThumbnailSource } from '~/utils/thumbnail';

defineProps<{
  res: ThumbnailSource & { sfu?: string; type: VariantType; name: string; authors: any[] };
  /** For lists with their own keyboard control */
  tabindex?: string;
}>();
</script>
<template>
  <!-- Lists highlight their rows themselves, the search also does it for the arrow keys -->
  <div class="@container relative isolate flex items-center gap-2.5 rounded-lg p-2">
    <!-- Link Overlay -->
    <ResourceLink :id="res.sfu || res.id" :type="res.type" :aria-label="res.name" :tabindex="tabindex" class="absolute inset-0 z-10 rounded-lg" />

    <div class="aspect-video h-10 shrink-0 overflow-hidden rounded-md">
      <ResourceThumbnail :resource="res" class="size-full object-cover" width="160" height="90" loading="lazy" alt="" />
    </div>

    <div class="min-w-0 flex-1">
      <div class="truncate text-sm font-medium text-highlighted">{{ res.name }}</div>
      <div class="truncate text-xs text-muted">
        by
        <ResourceAuthorList :authors="res.authors" plain :tabindex="tabindex" />
      </div>
    </div>

    <!-- Narrow lists only have space for the icon -->
    <div class="flex shrink-0 items-center gap-1.5 text-xs text-muted capitalize">
      <UIcon :name="typeIcons[res.type]" class="size-3.5" />
      <span class="@max-xs:sr-only">{{ res.type }}</span>
    </div>
  </div>
</template>
