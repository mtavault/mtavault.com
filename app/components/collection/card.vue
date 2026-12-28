<script lang="ts" setup>
import { formatItemCount, type CollectionPreview } from '~/utils/collection';

defineProps<{ collection: CollectionPreview }>();
</script>
<template>
  <article class="group relative isolate flex h-full flex-col overflow-hidden rounded-lg border border-default bg-(--surface-solid) transition-colors hover:border-accented">
    <!-- One big cover with two small ones next to it, or as many as there are -->
    <div class="grid aspect-2/1 grid-cols-3 grid-rows-2 gap-0.5 overflow-hidden">
      <div
        v-for="(cover, index) in collection.covers"
        :key="cover.id"
        class="overflow-hidden"
        :class="{ 'row-span-2': index === 0 || collection.covers.length === 2, 'col-span-2': index === 0 && collection.covers.length > 1, 'col-span-3': collection.covers.length === 1 }"
      >
        <!-- The zoom needs its own element, the thumbnail is already scaled -->
        <div class="size-full transition-transform duration-500 group-hover:scale-105">
          <ResourceThumbnail :resource="cover" :width="450" alt="" class="size-full object-cover" />
        </div>
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-1 p-4">
      <h3 class="text-lg! leading-tight font-semibold text-highlighted">
        <!-- The link covers the whole card -->
        <NuxtLink
          :to="`/collections/${collection.slug}`"
          class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
        >
          {{ collection.title }}
        </NuxtLink>
      </h3>
      <p v-if="collection.description" class="line-clamp-2 text-sm text-toned">{{ collection.description }}</p>
      <p class="mt-auto pt-1 text-sm text-muted tabular-nums">{{ formatItemCount(collection.count) }}</p>
    </div>
  </article>
</template>
