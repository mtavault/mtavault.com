<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import type { NavigationMenuItem } from '@nuxt/ui';

const route = useRoute();
const ability = useAbility();
const { t, localeProperties } = useI18n();
const { $api } = useNuxtApp();
const img = useImage();
const { user, loggedIn } = useUserSession();
const toast = useToast();
const { downloadFile, progress, completed, error: downloadError, downloading } = useFileDownload();

const { data, refresh, error } = await useResource(computed(() => route.params.id as string));

if (error.value || !data.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Map not found',
  });
}

const navItems: NavigationMenuItem[] = [
  {
    label: 'Description',
    to: {
      name: 'r-id',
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
      name: 'r-id-comments',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:comments',
  },
  {
    label: 'Files',
    to: {
      name: 'r-id-files',
      params: {
        id: route.params.id,
      },
    },
    icon: 'fas:folder',
  },
];

const selectedVersion = ref(data.value.isDownloadable && data.value.versions.length ? data.value.versions.find((v) => v.isLatest).number : undefined);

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

const isFavorited = computed(() => {
  return loggedIn.value && data.value.favs.some((x) => x.userId === user.value.id);
});

const fav = async () => {
  await $api(`/resource/${data.value.id}/fav`, { method: 'PATCH' });
  await refresh();
};

const downloadMap = async () => {
  try {
    await downloadFile(data.value.id, data.value.fileName);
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
  <UContainer>
    <div class="flex flex-col lg:grid lg:grid-cols-12 gap-4 items-start">
      <div class="max-lg:col-span-full lg:col-span-9 md:p-4 flex flex-col gap-4">
        <!-- Map ID -->
        <UPageCard variant="naked">
          <div class="flex gap-4">
            <!-- Image -->
            <div class="aspect-square w-24 h-24 relative overflow-hidden rounded-lg">
              <ResourceThumbnail :id="data.id" :width="250" class="aspect-square scale-150 object-cover" />
            </div>
            <!-- Name & Author -->
            <div class="flex flex-col justify-between">
              <div class="flex flex-col">
                <h4 class="text-highlighted">{{ data.name }}</h4>
                <div class="text-sm text-muted z-60 flex items-center gap-1">
                  <i18n-t keypath="common.by" />
                  <template v-for="(author, index) in data.authors">
                    <template v-if="index !== 0 && index < data.authors.length - 1">,&nbsp;</template>
                    <template v-else-if="index !== 0 && index === data.authors.length - 1">&nbsp;&&nbsp;</template>
                    <ResourceAuthor :author="author" class="z-60" />
                  </template>
                </div>
              </div>

              <!-- Info -->
              <ul class="flex justify-between gap-4">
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
                      <i18n-d :value="data.createdAt" format="medium" />
                    </template>
                  </UUser>
                </li>
              </ul>
            </div>

            <div class="ml-auto flex items-center">
              <!-- <UPageCard @click="fav" class="cursor-pointer">
                <div class="flex items-center gap-4">
                  <UIcon name="fas:heart" class="size-6" :class="isFavorited ? 'text-primary' : 'text-muted'" />
                  <span class="font-bold">Like</span>
                  <div class="ml-auto">
                    <UBadge :label="data.favs?.length" variant="soft" color="neutral" size="lg" />
                  </div>
                </div>
              </UPageCard> -->
              <!-- Like Button -->

              <UButton @click="fav" color="neutral" variant="ghost" size="xxl" class="group inline-flex items-center gap-3 bg-elevated hover:bg-accented/75 transition-all">
                <UIcon name="fas:heart" class="size-4 transition-all" :class="isFavorited ? 'text-primary scale-125' : 'text-muted group-hover:text-primary-400 group-hover:scale-110'" />

                <span class="text-sm font-semibold">Like</span>

                <span class="mx-0.5 h-4 w-px bg-white/10" />

                <span class="min-w-[1ch] text-xs tabular-nums transition-colors" :class="isFavorited ? 'text-primary' : 'text-muted'">
                  {{ Intl.NumberFormat('en-us', { notation: 'compact' }).format(data.favs?.length || 0) }}
                </span>
              </UButton>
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
      <div class="max-lg:col-span-full lg:col-span-3 md:p-4 sticky top-(--ui-header-height)">
        <div class="flex flex-col gap-4">
          <UButton label="Generate GIF & Thumbnail" @click="createGif" size="xl" loading-auto v-if="ability.can('manage', 'map')" />

          <!-- Download Card -->
          <UPageCard @click="downloadMap" class="cursor-pointer" v-if="data.isDownloadable && data.versions.length">
            <div class="flex items-center gap-4">
              <UIcon name="fas:download" class="size-6 text-primary" />
              <div class="flex flex-col">
                <span class="font-bold">Download</span>
                <span class="text-xs text-muted font-mono">22.21mb</span>
              </div>
              <div class="ml-auto">
                <USelect v-model="selectedVersion" :items="data.versions.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))" label-key="number" value-key="number" v-if="data.versions.length > 1">
                  v{{ selectedVersion }}
                  <template #item-label="{ item }"> v{{ item.number }} </template>
                </USelect>
                <UBadge :label="`v${data.versions.at(-1).number}`" variant="soft" color="neutral" size="lg" v-else />
              </div>
            </div>
          </UPageCard>

          <!-- Data Card -->
          <PageResourceDataCard />

          <!-- Most Used Objects Card -->
          <PageResourceMostUsedObjects />
        </div>
      </div>
    </div>
  </UContainer>
</template>
