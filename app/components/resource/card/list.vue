<script lang="ts" setup>
import { typeIcons, typeLabels, type VariantType } from '~/utils/resource';

defineProps<{
  /** Placeholders are shown while it's missing */
  resources?: any[];
  isLoading?: boolean;
  placeholders?: number;
}>();

const GRID = 'grid-cols-[repeat(auto-fill,minmax(18.5rem,1fr))] gap-4';
</script>
<template>
  <!-- CSS picks one of them, the server doesn't know the size of the screen. Pictures of the hidden one are not loaded. -->
  <div class="transition-opacity" :class="{ 'opacity-50': isLoading && resources }">
    <div class="flex flex-col gap-2 sm:hidden">
      <template v-if="resources">
        <ResourceCardHorizontal v-for="res in resources" :key="res.id" :res="res" />
      </template>
      <template v-else>
        <USkeleton v-for="i in placeholders" :key="i" class="h-22 rounded-lg" />
      </template>
    </div>

    <div class="hidden sm:grid" :class="GRID">
      <template v-if="resources">
        <ResourceCardVertical v-for="res in resources" :key="res.id" :res="res">
          <template #labels>
            <span v-if="res.type !== 'map'" class="inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2 py-1 text-xs font-medium">
              <UIcon :name="typeIcons[res.type as VariantType]" class="size-3" />
              {{ typeLabels[res.type as VariantType] }}
            </span>
            <!-- Only their authors see these -->
            <span v-if="res.isPrivate || res.isPublished === false" class="inline-flex gap-1 rounded-full bg-black/80"><ResourceStatus :res="res" compact /></span>
          </template>
        </ResourceCardVertical>
      </template>
      <template v-else>
        <USkeleton v-for="i in placeholders" :key="i" class="h-72 rounded-lg" />
      </template>
    </div>
  </div>
</template>
