<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import { useFileDownload } from '~/composables/useFileDownload';

defineProps<{
  res: any;
  /** Of the link to its page */
  target?: string;
  /** Has a border in the color of the award */
  isMarked?: boolean;
}>();

const { downloadFile, downloading } = useFileDownload();

const { coverImage } = useBlurredCover();

const wrapper = useTemplateRef('wrapper');
const { elementX, elementY, isOutside } = useMouseInElement(wrapper);
const isHovered = useElementHover(wrapper);
</script>
<template>
  <!-- With a button at the bottom it only grows from there, so the button stays below the mouse -->
  <div class="relative min-w-0" :class="{ 'origin-bottom transition-transform hover:z-55 hover:scale-105': $slots.footer }">
    <!-- Skeleton to match parent height to absolute content -->
    <div class="invisible pointer-events-none border">
      <div class="p-1">
        <div class="w-full aspect-video" />
      </div>
      <div class="flex flex-col gap-2 p-3">
        <h4 class="text-lg! leading-tight">&thinsp;</h4>
        <p class="py-0.5 text-sm">&thinsp;</p>
      </div>
      <div v-if="$slots.footer" class="px-3 pb-3"><UButton label="&thinsp;" block /></div>
    </div>

    <!-- Actual Card -->
    <div
      ref="wrapper"
      class="group absolute inset-0 h-fit rounded-lg transition-all z-50 hover:z-55 origin-top"
      :class="{ 'hover:scale-105 hover:-translate-y-20': !$slots.footer }"
      :style="{
        '--spotlight-x': `${elementX}px`,
        '--spotlight-y': `${elementY}px`,
      }"
    >
      <!-- <div
        class="absolute top-0 left-0 w-full h-full -z-10 rounded-lg transition-all bg-elevated/50 opacity-0 group-hover:opacity-100 pointer-events-none [--spotlight-size:500px] before:absolute before:-inset-px before:pointer-events-none before:rounded-[inherit] before:bg-[radial-gradient(var(--spotlight-size)_var(--spotlight-size)_at_calc(var(--spotlight-x,0px))_calc(var(--spotlight-y,0px)),var(--spotlight-color),transparent_30%)] [--spotlight-color:var(--ui-primary)]"
      /> -->

      <div
        class="relative isolate overflow-clip bg-(--surface-solid) group-hover:shadow-xl shadow-black/50 rounded-lg transition-all border"
        :class="isMarked ? 'border-(--award-color) ring-1 ring-(--award-color)' : 'border-default group-hover:border-accented'"
      >
        <!-- Link Overlay, has to share the stacking context with the buttons and links above it -->
        <ResourceLink :id="res.sfu" :type="res.type" :aria-label="res.name" :title="res.name" :target="target" class="absolute inset-0 z-50" />

        <!-- Colored by its own cover, like the map page -->
        <div class="absolute inset-0 -z-10 bg-cover bg-center" :style="{ backgroundImage: coverImage(res) }" />
        <div class="absolute inset-0 -z-10 bg-linear-to-b from-(--surface-solid)/70 to-(--surface-solid)/82" />

        <!-- Image -->
        <div class="p-1 group-hover:p-0 transition-all">
          <div class="w-full rounded-lg overflow-hidden aspect-video relative pointer-events-none shadow-md shadow-(color:--ui-bg-muted)">
            <ResourceThumbnail :resource="res" :key="res.id + 'thumb'" :width="450" class="w-full object-cover h-full z-1 aspect-video" />
            <Transition name="fade" v-if="res.videoID">
              <LazyResourcePreview
                :id="res.id"
                :key="res.id + 'anim'"
                class="w-full h-full object-cover transition-all absolute top-0 left-0 z-20 scale-175"
                :class="{ 'scale-100!': isHovered }"
                v-if="isHovered"
              />
            </Transition>
            <!-- Difficulty -->
            <ResourceDifficultyBadge :difficulty="res.difficulty" class="absolute top-2 left-2 z-30" />
            <div v-if="$slots.badge" class="absolute top-2 right-2 z-30 flex"><slot name="badge" /></div>
          </div>
        </div>

        <!-- Map Name & Author -->
        <div class="flex flex-col gap-2 p-3">
          <h4 class="truncate text-lg! leading-tight text-highlighted">{{ res.name }}</h4>
          <ResourceAuthorList :authors="res.authors" />
        </div>

        <div v-if="$slots.footer" class="relative z-60 px-3 pb-3"><slot name="footer" /></div>

        <div class="flex flex-col gap-4">
          <!-- Hover Data -->
          <div class="grid grid-rows-[0fr] opacity-0 transition-all duration-300 group-hover:grid-rows-[1fr] group-hover:opacity-100">
            <div class="min-h-0 overflow-clip">
              <div class="flex flex-col gap-4 p-3 pt-0">
                <USeparator />
                <!-- Description -->
                <p class="text-muted text-sm" v-if="res.description">{{ res.description }}</p>
                <!-- Tags -->
                <div class="flex items-center gap-1.5 flex-wrap" v-if="res.tags?.length">
                  <ResourceTag v-for="tag in res.tags" :key="tag.tagId" :tag="tag.tagId" :is-special="tag.isSpecial" class="z-60" />
                </div>
                <!-- Stats, date & download -->
                <div class="flex items-center justify-between gap-4">
                  <div class="flex flex-col gap-2 text-muted">
                    <ResourceStats :res="res" />
                    <time class="text-xs" :datetime="res.createdAt">
                      {{ new Date(res.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric', day: 'numeric', timeZone: 'UTC' }) }}
                    </time>
                  </div>
                  <UButton
                    v-if="res.isDownloadable && res.versions?.length"
                    icon="fas:download"
                    variant="solid"
                    size="xl"
                    class="z-60 shrink-0 rounded-full p-3"
                    :aria-label="`Download ${res.name}`"
                    :loading="downloading"
                    @click="downloadFile(res.id)"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
