<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import { difficultyColors, typeIcons } from '~/utils/resource';

const props = defineProps<{
  res: any;
}>();

const toast = useToast();
const { downloadFile, error: downloadError, downloading } = useFileDownload();

const { coverImage } = useBlurredCover();

const wrapper = useTemplateRef('wrapper');
const isHovered = useElementHover(wrapper);
const difficultyColor = computed(() => difficultyColors[props.res.difficulty as keyof typeof difficultyColors]);

const MAX_TAGS = 5;
const tags = computed(() => props.res.tags?.map((tag) => tag.tagId) ?? []);

const compact = (value?: number) => Intl.NumberFormat('en-us', { notation: 'compact' }).format(value || 0);
const stats = computed(() => [
  { icon: 'fas:eye', label: 'Views', value: compact(props.res.views) },
  { icon: 'fas:download', label: 'Downloads', value: compact(props.res.downloads) },
  { icon: 'fas:heart', label: 'Likes', value: compact(props.res.favs?.length) },
]);

const size = computed(() => {
  const version = props.res.versions?.find((v: any) => v.isLatest);
  if (!version?.size) return;
  const mb = version.size / (1024 * 1024);
  return mb < 0.1 ? `${Math.ceil(version.size / 1024)} KB` : `${mb.toFixed(1)} MB`;
});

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
  <article
    ref="wrapper"
    class="group relative isolate flex min-h-28 items-center gap-4 overflow-hidden rounded-lg border border-default bg-(--surface-solid) py-3 pr-3 pl-36 transition-colors hover:border-accented sm:min-h-34 sm:pr-5 sm:pl-72"
  >
    <!-- Link Overlay -->
    <ResourceLink :id="res.sfu || res.id" :type="res.type" :aria-label="res.name" class="absolute inset-0 z-10 rounded-lg" />

    <!-- Colored by its own cover, like the map page -->
    <div class="absolute inset-0 -z-10 bg-cover bg-center" :style="{ backgroundImage: coverImage(res.id) }" />
    <div class="absolute inset-0 -z-10 bg-linear-to-r from-(--surface-solid)/80 to-(--surface-solid)/90 transition-opacity group-hover:opacity-80" />

    <!-- Cover, fades into the card -->
    <div class="absolute inset-y-0 left-0 w-36 overflow-hidden mask-r-from-55% mask-r-to-100% sm:w-72">
      <ResourceThumbnail :id="res.id" :width="450" alt="" class="size-full scale-125 object-cover transition-transform duration-500 group-hover:scale-135" />
      <Transition name="fade">
        <NuxtImg v-if="res.videoID && isHovered" :src="`/${res.id}/images/yt-preview.webp`" provider="cdn" alt="" class="absolute inset-0 size-full object-cover" />
      </Transition>
    </div>
    <!-- Difficulty, shown below the authors on small screens -->
    <span
      class="absolute top-2.5 left-2.5 hidden items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium sm:inline-flex"
      :class="difficultyColor.text"
      v-if="difficultyColor"
    >
      <span class="size-1.5 rounded-full" :class="difficultyColor.dot" />
      {{ difficulty[res.difficulty] }}
    </span>
    <span class="absolute top-2.5 left-2.5 hidden items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium capitalize sm:inline-flex" v-else>
      <UIcon :name="typeIcons[res.type as keyof typeof typeIcons]" class="size-3" />
      {{ res.type }}
    </span>

    <!-- Name, authors & tags -->
    <div class="flex min-w-0 flex-1 flex-col gap-2">
      <div class="flex min-w-0 items-center gap-2">
        <h3 class="truncate text-lg! leading-tight font-bold text-highlighted sm:text-xl!" :title="res.name">{{ res.name }}</h3>
        <UBadge v-if="res.isPublished === false" label="Waiting" title="Waiting for approval" icon="fas:clock" color="info" variant="soft" size="sm" class="shrink-0 rounded-full px-2" />
        <UBadge v-if="res.isPrivate" label="Private" icon="fas:lock" color="warning" variant="soft" size="sm" class="shrink-0 rounded-full px-2" />
      </div>
      <div class="flex max-h-7 flex-wrap items-center gap-1 overflow-hidden text-sm text-muted">
        <span class="max-sm:hidden">by</span>
        <ResourceAuthor v-for="author in res.authors" :key="author.id" :author="author" class="relative z-20" />
      </div>
      <span class="inline-flex items-center gap-1.5 text-xs font-medium sm:hidden" :class="difficultyColor.text" v-if="difficultyColor">
        <span class="size-1.5 rounded-full" :class="difficultyColor.dot" />
        {{ difficulty[res.difficulty] }}
      </span>
      <div class="hidden flex-wrap gap-1.5 sm:flex" v-if="tags.length">
        <ResourceTag v-for="tag in tags.slice(0, MAX_TAGS)" :key="tag" :tag="tag" class="relative z-20" />
        <span v-if="tags.length > MAX_TAGS" class="relative z-20 rounded-full bg-elevated px-2.5 py-0.5 text-xs font-medium text-muted" :title="tags.slice(MAX_TAGS).join(', ')">+{{ tags.length - MAX_TAGS }}</span>
      </div>
    </div>

    <!-- Stats, date & size -->
    <div class="hidden shrink-0 flex-col items-end gap-2 text-sm text-muted tabular-nums md:flex">
      <dl class="flex gap-4">
        <div v-for="stat in stats" :key="stat.label" class="flex items-center gap-1.5" :title="stat.label">
          <dt>
            <UIcon :name="stat.icon" class="block size-3.5" />
            <span class="sr-only">{{ stat.label }}</span>
          </dt>
          <dd class="font-medium text-toned">{{ stat.value }}</dd>
        </div>
      </dl>
      <p class="text-xs">
        <time :datetime="res.createdAt">{{ new Date(res.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric', day: 'numeric', timeZone: 'UTC' }) }}</time>
        <template v-if="size"> • {{ size }}</template>
      </p>
    </div>

    <UButton
      v-if="res.isDownloadable && res.versions?.length"
      icon="fas:download"
      color="neutral"
      size="xl"
      class="relative z-20 shrink-0 rounded-full p-3 transition-colors group-hover:bg-primary group-hover:text-white hover:bg-primary-600 active:bg-primary-600"
      :aria-label="`Download ${res.name}`"
      :loading="downloading"
      @click="downloadMap"
    />
    <div class="w-12 shrink-0" v-else />
  </article>
</template>
