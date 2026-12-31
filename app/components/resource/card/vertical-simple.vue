<script lang="ts" setup>
const props = defineProps<{
  res: any;
  /** Visible right away, so its picture is loaded first */
  isFirst?: boolean;
}>();

const wrapper = useTemplateRef('wrapper');
const isHovered = useElementHover(wrapper);
</script>
<template>
  <article ref="wrapper" class="relative isolate aspect-video min-w-0 overflow-hidden rounded-lg border border-default bg-default transition-colors hover:border-accented">
    <!-- Link Overlay -->
    <ResourceLink
      :id="res.sfu"
      :type="res.type"
      :aria-label="res.name"
      :title="res.name"
      class="absolute inset-0 z-30 rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    />

    <!-- Image -->
    <ResourceThumbnail :resource="res" :width="960" :loading="isFirst ? 'eager' : 'lazy'" :fetchpriority="isFirst ? 'high' : undefined" alt="" class="absolute inset-0 size-full object-cover" />

    <!-- Preview -->
    <Transition name="fade">
      <ResourcePreview v-if="res.previewUrl && isHovered" :src="res.previewUrl" :image="res.previewUrlAlt" class="absolute inset-0 size-full object-cover" />
    </Transition>

    <div class="absolute top-3 left-3 z-20 flex gap-2">
      <slot name="badges" />
      <ResourceDifficultyBadge :difficulty="res.difficulty" />
    </div>

    <div class="absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-linear-to-t from-default via-default/70 to-transparent p-4 pt-16">
      <div v-if="$slots['above-title']" class="flex flex-wrap gap-2"><slot name="above-title" /></div>
      <h3 class="truncate leading-tight font-bold text-highlighted">{{ res.name }}</h3>

      <!-- Leaves space for the arrows of the carousel -->
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 sm:pr-24">
        <ResourceAuthorList :authors="res.authors" />
        <ResourceStats :res="res" />
      </div>
    </div>
  </article>
</template>
