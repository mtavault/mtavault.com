<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import { difficultyColors } from '~/utils/resource';

const props = defineProps<{
  res: any;
}>();

const toast = useToast();
const { downloadFile, error: downloadError, downloading } = useFileDownload();

const { coverImage } = useBlurredCover();

const wrapper = useTemplateRef('wrapper');
const { elementX, elementY, isOutside } = useMouseInElement(wrapper);
const isHovered = useElementHover(wrapper);
const difficultyColor = computed(() => difficultyColors[props.res.difficulty as keyof typeof difficultyColors]);

const downloadMap = async () => {
  try {
    await downloadFile(props.res.id, props.res.fileName);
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
  <div class="relative min-w-0">
    <!-- Skeleton to match parent height to absolute content -->
    <div class="invisible pointer-events-none">
      <div class="p-1">
        <div class="w-full aspect-video" />
      </div>
      <div class="flex flex-col gap-2 p-3">
        <h4 class="font-bold">&thinsp;</h4>
        <p class="text-sm">&thinsp;</p>
      </div>
    </div>

    <!-- Actual Card -->
    <div
      ref="wrapper"
      class="group absolute inset-0 h-fit rounded-lg transition-all z-50 hover:z-55 hover:scale-105 hover:-translate-y-20 origin-top"
      :style="{
        '--spotlight-x': `${elementX}px`,
        '--spotlight-y': `${elementY}px`,
      }"
    >
      <!-- <div
        class="absolute top-0 left-0 w-full h-full -z-10 rounded-lg transition-all bg-elevated/50 opacity-0 group-hover:opacity-100 pointer-events-none [--spotlight-size:500px] before:absolute before:-inset-px before:pointer-events-none before:rounded-[inherit] before:bg-[radial-gradient(var(--spotlight-size)_var(--spotlight-size)_at_calc(var(--spotlight-x,0px))_calc(var(--spotlight-y,0px)),var(--spotlight-color),transparent_30%)] [--spotlight-color:var(--ui-primary)]"
      /> -->

      <div
        class="relative isolate overflow-hidden bg-(--surface-solid) group-hover:shadow-xl shadow-black/50 rounded-lg transition-all group-hover:border-accented border border-default"
      >
        <!-- Link Overlay, has to share the stacking context with the buttons and links above it -->
        <ResourceLink :id="res.sfu" :type="res.type" :aria-label="res.name" class="absolute inset-0 z-50" />

        <!-- Colored by its own cover, like the map page -->
        <div class="absolute inset-0 -z-10 bg-cover bg-center" :style="{ backgroundImage: coverImage(res) }" />
        <div class="absolute inset-0 -z-10 bg-linear-to-b from-(--surface-solid)/70 to-(--surface-solid)/82" />

        <!-- Image -->
        <div class="p-1 group-hover:p-0 transition-all">
          <div class="w-full rounded-lg overflow-hidden aspect-video relative pointer-events-none shadow-md shadow-(color:--ui-bg-muted)">
            <ResourceThumbnail :resource="res" :key="res.id + 'thumb'" :width="450" class="w-full object-cover h-full z-1 aspect-video" />
            <Transition name="fade" v-if="res.videoID">
              <LazyNuxtImg
                :src="`/${res.id}/images/yt-preview.webp`"
                :key="res.id + 'anim'"
                class="w-full h-full object-cover transition-all absolute top-0 left-0 z-20 scale-175"
                :class="{ 'scale-100!': isHovered }"
                provider="cdn"
                placeholder="/img/fallback.webp"
                v-if="isHovered"
              />
            </Transition>
            <!-- Difficulty -->
            <span class="absolute top-2 left-2 z-30 inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2 py-1 text-xs font-medium" :class="difficultyColor.text" v-if="difficultyColor">
              <span class="size-1.5 rounded-full" :class="difficultyColor.dot" />
              {{ difficulty[res.difficulty] }}
            </span>
          </div>
        </div>

        <!-- Map Name & Author -->
        <div class="flex flex-col gap-2 p-3">
          <h4 class="text-highlighted">{{ res.name }}</h4>
          <div class="text-sm text-muted z-60 flex items-center gap-1">
            by
            <template v-for="author in res.authors" :key="author.id">
              <ResourceAuthor :author="author" class="z-60" />
            </template>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          <!-- Hover Data -->
          <div class="grid grid-rows-[0fr] opacity-0 transition-all duration-300 group-hover:grid-rows-[1fr] group-hover:opacity-100">
            <div class="overflow-hidden">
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
                    @click="downloadMap"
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
