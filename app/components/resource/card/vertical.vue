<script lang="ts" setup>
const props = defineProps<{
  res: any;
}>();

const toast = useToast();
const { downloadFile, progress, completed, error: downloadError, downloading } = useFileDownload();

const wrapper = useTemplateRef('wrapper');
const { elementX, elementY, isOutside } = useMouseInElement(wrapper);
const isHovered = useElementHover(wrapper);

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
      <div class="flex flex-col gap-2 p-2">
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
      <!-- Link Overlay -->
      <ResourceLink :id="res.sfu" :type="res.type" class="absolute top-0 left-0 w-full h-full z-50" />

      <!-- <div
        class="absolute top-0 left-0 w-full h-full -z-10 rounded-lg transition-all bg-elevated/50 opacity-0 group-hover:opacity-100 pointer-events-none [--spotlight-size:500px] before:absolute before:-inset-px before:pointer-events-none before:rounded-[inherit] before:bg-[radial-gradient(var(--spotlight-size)_var(--spotlight-size)_at_calc(var(--spotlight-x,0px))_calc(var(--spotlight-y,0px)),var(--spotlight-color),transparent_30%)] [--spotlight-color:var(--ui-primary)]"
      /> -->

      <div
        class="bg-elevated/50 group-hover:shadow-md shadow-(color:--ui-bg-muted) group-hover:bg-elevated backdrop-blur-3xl rounded-lg transition-all group-hover:border-accented/50 border border-transparent"
      >
        <!-- Image -->
        <div class="p-1 group-hover:p-0 transition-all">
          <div class="w-full rounded-lg overflow-hidden aspect-video relative pointer-events-none shadow-md shadow-(color:--ui-bg-muted)">
            <ResourceThumbnail :id="res.id" :key="res.id + 'thumb'" :width="450" class="w-full object-cover scale-125 h-full z-1 aspect-video" />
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
          </div>
        </div>

        <!-- Map Name & Author -->
        <div class="flex flex-col gap-2 p-2">
          <h4 class="text-highlighted">{{ res.name }}</h4>
          <div class="text-sm text-muted z-60 flex items-center gap-1">
            by
            <template v-for="(author, index) in res.authors">
              <template v-if="index !== 0 && index < res.authors.length - 1">,&nbsp;</template>
              <template v-else-if="index !== 0 && index === res.authors.length - 1">&nbsp;&&nbsp;</template>
              <ResourceAuthor :author="author" class="z-60" />
            </template>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          <!-- Hover Data -->
          <div class="grid grid-rows-[0fr] opacity-0 transition-all duration-300 group-hover:grid-rows-[1fr] group-hover:opacity-100">
            <div class="overflow-hidden">
              <div class="flex flex-col gap-4 p-2">
                <USeparator type="dashed" />
                <!-- Description -->
                <p class="text-muted text-sm" v-if="res.description">{{ res.description }}</p>
                <p class="text-muted text-xs italic" v-else>No description...</p>
                <USeparator type="dashed" />
                <!-- Tags -->
                <div class="flex items-center gap-2 flex-wrap" v-if="res.tags?.length">
                  <UBadge v-for="tag in res.tags" variant="outline" size="sm">
                    {{ tag.tagId }}
                  </UBadge>
                </div>
                <!-- Data (Views, Downloads, Rating, Awards, Release Date) -->
                <ul class="flex gap-4">
                  <li>
                    <UUser :avatar="{ icon: 'fas:eye' }" :description="Intl.NumberFormat('en-us', { notation: 'compact' }).format(res.views)" />
                  </li>
                  <li>
                    <UUser :avatar="{ icon: 'fas:download' }" :description="Intl.NumberFormat('en-us', { notation: 'compact' }).format(res.downloads)" />
                  </li>
                  <li>
                    <UUser :avatar="{ icon: 'fas:hearts' }" :description="res.favs?.length || '0'" />
                  </li>
                  <li>
                    <UUser :avatar="{ icon: 'fas:award' }" :description="res.awardCount || '0'" />
                  </li>
                </ul>
                <USeparator type="dashed" />
                <!-- Buttons -->
                <div class="flex justify-between gap-4 z-60">
                  <UUser :avatar="{ icon: 'fas:calendar-days' }">
                    <template #description>
                      {{ new Date(res.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric', day: '2-digit' }) }}
                    </template>
                  </UUser>
                  <UButton
                    label="Download"
                    color="primary"
                    icon="fas:download"
                    variant="solid"
                    size="sm"
                    @click="downloadMap"
                    :disabled="downloading || downloadError?.length > 0"
                    v-if="res.isDownloadable"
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
