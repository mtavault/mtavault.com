<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import type { NavigationMenuItem } from '@nuxt/ui';

const route = useRoute();
const ability = useAbility();
const { $api } = useNuxtApp();
const img = useImage();
const { user, loggedIn } = useUserSession();
const toast = useToast();
const { downloadFile, progress, completed, error: downloadError, downloading } = useFileDownload();

const { data, refresh, error } = await useResource(computed(() => route.params.id as string));

if (error.value || !data.value) {
  const status = error.value?.statusCode ?? 404;
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Map not found' : 'Could not load map',
    fatal: true,
  });
}

const navItems: NavigationMenuItem[] = [
  {
    label: 'Description',
    to: {
      name: 'maps-id',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:file-lines',
    exact: true,
  },
  {
    label: 'Comments',
    to: {
      name: 'maps-id-comments',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:comments',
  },
  {
    label: 'Files',
    to: {
      name: 'maps-id-files',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:folder',
  },
];

const selectedVersion = ref(data.value.isDownloadable && data.value.versions.length ? data.value.versions?.find((v) => v.isLatest) : undefined);

const seo = {
  title: data.value.name,
  description: `by ${new Intl.ListFormat('en', { style: 'short' }).format(data.value.authors.map((x) => x.name))}`,
  image: data.value.videoID ? img(`/${data.value.id}/images/yt-preview.webp`, {}, { provider: 'cdn' }) : undefined,
  imageAlt: data.value.videoID ? img(`/${data.value.id}/images/yt-thumbnail.jpg`, {}, { provider: 'cdn' }) : undefined,
  video: data.value.videoID ? `https://www.youtube.com/embed/${data.value.videoID}` : undefined,
};

useSeoMeta({
  ogSiteName: 'mtavault.com » Map',
  title: seo.title,
  ogTitle: seo.title,
  twitterTitle: seo.title,

  description: seo.description,
  ogDescription: seo.description,

  ogImage: seo.image,
  ogImageAlt: seo.imageAlt,

  articlePublishedTime: data.value?.createdAt,
  articleModifiedTime: data.value?.updatedAt,

  ogType: 'video.other',
  ogVideoSecureUrl: seo.video,
  ogVideoUrl: seo.video,
  ogVideo: seo.video,
  ogVideoWidth: 1280,
  ogVideoHeight: 720,
});

const versions = computed(() => [...(data.value?.versions ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

const downloadInfo = computed(() => {
  const version = selectedVersion.value;
  return [version && `v${version.number}`, version?.size && `${(version.size / (1024 * 1024)).toFixed(2)} MB`].filter(Boolean).join(' • ');
});

const downloadMap = async () => {
  try {
    await downloadFile(data.value.id, data.value.fileName, selectedVersion.value?.number);
  } catch (err) {
    toast.add({
      color: 'error',
      title: 'Download Failed',
      description: downloadError.value || 'Unknown Error',
      icon: 'fas:user-robot-xmarks',
    });
  }
};

const createGif = async () => {
  await $api(`/resource/${data.value.id}/preview`, { method: 'PUT' });
};
</script>
<template>
  <AppBackdrop :resource-id="data.id" />
  <!-- Keeps the z-index of the video below the header and menus -->
  <UContainer class="isolate">
    <div class="flex flex-col lg:grid lg:grid-cols-12 gap-4 items-start">
      <div class="max-lg:w-full lg:col-span-9 md:p-4 flex min-w-0 flex-col gap-4">
        <!-- Map ID -->
        <UPageCard variant="naked">
          <div class="flex gap-4 sm:gap-6 items-stretch max-sm:flex-col">
            <!-- Image -->
            <div class="aspect-video w-full sm:w-64 shrink-0 relative overflow-hidden rounded-lg shadow-lg shadow-black/40">
              <ResourceThumbnail :id="data.id" :width="500" class="size-full scale-125 object-cover" />
            </div>
            <!-- Name & Author -->
            <div class="flex min-w-0 flex-col gap-2 justify-between">
              <div class="flex flex-col gap-2">
                <h2 class="text-highlighted font-bold leading-tight wrap-break-word">{{ data.name }}</h2>
                <div class="text-sm text-muted z-60 flex flex-wrap items-center gap-1">
                  by
                  <ResourceAuthor :author="author" :key="author.id" class="z-60" v-for="(author, index) in data.authors" />
                </div>
              </div>

              <!-- Description -->
              <p class="text-sm text-muted" v-if="data.description">{{ data.description }}</p>
            </div>

            <div class="sm:ml-auto flex sm:items-end flex-col justify-between gap-4">
              <!-- Like Button -->
              <ResourceLikeButton :resource-id="data.id" v-model:liked="data.isFavorited" v-model:count="data.favCount" />

              <!-- Info -->

              <ul class="flex flex-wrap sm:justify-end gap-x-4 gap-y-2">
                <li>
                  <UUser :avatar="{ icon: 'fas:eye' }" :description="Intl.NumberFormat('en-us', { notation: 'compact' }).format(data.views)" />
                </li>
                <li>
                  <UUser :avatar="{ icon: 'fas:download' }" :description="Intl.NumberFormat('en-us', { notation: 'compact' }).format(data.downloads)" />
                </li>
                <li>
                  <UUser :avatar="{ icon: 'fas:award' }" :description="data.awardCount || '0'" />
                </li>
                <li>
                  <UUser :avatar="{ icon: 'fas:calendar-days' }">
                    <template #description>
                      {{ new Date(data.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric', day: '2-digit' }) }}
                    </template>
                  </UUser>
                </li>
              </ul>
            </div>
          </div>
        </UPageCard>

        <!-- Content Container -->
        <UNavigationMenu
          :items="navItems"
          :ui="{
            root: 'border-b border-default py-2 gap-4',
            item: 'py-0',
            link: 'px-4 gap-2',
            linkLeadingIcon: 'size-6',
            linkLabel: 'font-normal',
          }"
        />
        <NuxtPage key="resource" keepalive />
      </div>
      <div class="max-lg:w-full lg:col-span-3 md:p-4 lg:sticky top-(--ui-header-height)">
        <div class="flex flex-col gap-4">
          <!-- Download -->
          <div class="flex items-stretch gap-2" v-if="data.isDownloadable && data.versions.length">
            <UButton @click="downloadMap" icon="fas:download" variant="solid" size="xxl" class="flex-1 shadow-lg shadow-primary/20" :loading="downloading">
              <span class="flex flex-col items-start leading-tight">
                <span class="font-bold">Download</span>
                <span class="text-xs opacity-80">{{ downloadInfo }}</span>
              </span>
            </UButton>
            <USelectMenu v-model="selectedVersion" :items="versions" label-key="number" :search-input="false" size="xl" aria-label="Version" v-if="data.versions.length > 1">
              v{{ selectedVersion?.number }}
              <template #item-label="{ item }"> v{{ item.number }} </template>
            </USelectMenu>
          </div>

          <!-- Data Card -->
          <PageResourceDataCard />

          <!-- Most Used Objects Card -->
          <PageResourceMostUsedObjects />

          <UButton label="Generate GIF & Thumbnail" @click="createGif" size="xl" loading-auto v-if="ability.can('manage', 'map')" />
        </div>
      </div>
    </div>
  </UContainer>
</template>
