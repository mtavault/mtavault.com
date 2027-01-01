<script lang="ts" setup>
import { typeIcons, typeLabels, type VariantType } from '~/utils/resource';

defineProps<{
  res: any;
}>();
</script>
<template>
  <!-- For small screens, everything else has enough space for the other cards -->
  <article class="relative flex items-center gap-3 rounded-lg border border-default bg-elevated p-2">
    <!-- Link Overlay -->
    <ResourceLink :id="res.sfu || res.id" :type="res.type" :aria-label="res.name" class="absolute inset-0 z-10 rounded-lg" />

    <div class="aspect-video w-32 shrink-0 overflow-hidden rounded-md">
      <ResourceThumbnail :resource="res" :width="450" alt="" class="size-full object-cover" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <h3 class="truncate text-base! leading-tight font-semibold text-highlighted">{{ res.name }}</h3>
      <div v-if="res.authors.length" class="truncate text-sm text-muted">by <ResourceAuthorList :authors="res.authors" plain class="relative z-20" /></div>

      <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <ResourceDifficultyBadge v-if="res.difficulty" :difficulty="res.difficulty" plain />
        <span v-else class="inline-flex items-center gap-1.5 font-medium text-toned">
          <UIcon :name="typeIcons[res.type as VariantType]" class="size-3" />
          {{ typeLabels[res.type as VariantType] }}
        </span>
        <ResourceStatus :res="res" compact />
      </div>
    </div>
  </article>
</template>
