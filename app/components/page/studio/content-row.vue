<script lang="ts" setup>
import { formatDate } from '~/utils/format';
import { typeIcons, typePaths, type VariantType } from '~/utils/resource';

const props = defineProps<{ res: any }>();

const type = computed(() => props.res.type as VariantType);
</script>
<template>
  <div class="relative isolate flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-accented">
    <!-- Link Overlay -->
    <NuxtLink :to="`/studio/content/${res.id}`" :aria-label="`Edit ${res.name}`" class="absolute inset-0 z-10 rounded-lg" />

    <div class="aspect-video h-12 shrink-0 overflow-hidden rounded-md">
      <ResourceThumbnail :resource="res" :width="160" class="size-full object-cover" loading="lazy" alt="" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <div class="flex min-w-0 items-center gap-2">
        <span class="truncate text-sm font-medium text-highlighted">{{ res.name }}</span>
        <ResourceStatus :res="res" compact />
      </div>
      <p class="flex items-center gap-1.5 text-xs text-muted">
        <UIcon :name="typeIcons[type]" class="size-3.5" />
        <span class="capitalize">{{ type }}</span>
        • <time :datetime="res.createdAt">{{ formatDate(res.createdAt) }}</time>
      </p>
    </div>

    <ResourceStats :res="res" class="max-md:hidden" />

    <UButton
      :to="`/${typePaths[type]}/${res.sfu || res.id}`"
      icon="fas:arrow-up-right-from-square"
      color="neutral"
      variant="ghost"
      title="View page"
      :aria-label="`View the page of ${res.name}`"
      class="z-20"
    />
  </div>
</template>
