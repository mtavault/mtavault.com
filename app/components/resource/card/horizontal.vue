<script lang="ts" setup>
const props = defineProps<{
  res: any;
}>();

const { t, localeProperties } = useI18n();
const toast = useToast();
const { downloadFile, progress, completed, error: downloadError, downloading } = useFileDownload();

const wrapper = useTemplateRef('wrapper');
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
  <ResourceLink ref="wrapper" :id="res.id" :type="res.type" class="rounded-lg border border-default bg-elevated relative">
    <div class="absolute top-1 right-1 z-10 bg-accented px-2 py-1 rounded-lg text-xs text-muted">
      {{ res.type }}
    </div>
    <div class="flex gap-4 p-2">
      <div class="rounded-lg overflow-hidden aspect-video relative pointer-events-none h-32">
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
      <div class="flex gap-8 flex-1">
        <div class="flex flex-col justify-between">
          <div class="flex flex-col">
            <h4 class="text-highlighted">{{ res.name }}</h4>
            <div class="text-sm text-muted z-60 flex items-center gap-1">
              <i18n-t keypath="common.by" />
              <template v-for="(author, index) in res.authors">
                <template v-if="index !== 0 && index < res.authors.length - 1">,&nbsp;</template>
                <template v-else-if="index !== 0 && index === res.authors.length - 1">&nbsp;&&nbsp;</template>
                <ResourceAuthor :author="author" class="z-60" />
              </template>
            </div>
          </div>

          <div class="flex flex-col">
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
          </div>
        </div>

        <USeparator orientation="vertical" class="h-full ml-auto" />

        <div class="flex flex-col justify-center">
          <div class="flex flex-col justify-between gap-4 z-60">
            <UUser :avatar="{ icon: 'fas:calendar-days' }">
              <template #description>
                <i18n-d :value="res.createdAt" format="medium" />
              </template>
            </UUser>
            <UButton :label="t('common.download')" color="primary" icon="fas:download" variant="solid" size="sm" @click="downloadMap" :disabled="downloading || downloadError?.length > 0" />
          </div>
        </div>
        <div />
      </div>
    </div>
  </ResourceLink>
</template>
