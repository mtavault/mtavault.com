<script lang="ts" setup>
import { useBreadcrumbs } from '~/composables/useBreadcrumbs';
import { useResourceSeo } from '~/composables/useResourceSeo';
import { useViewCounter } from '~/composables/useViewCounter';
import { gamemodeLabels, typeLabels, typePaths, typePlurals, type VariantType } from '~/utils/resource';
import { useCurrentUrl } from '~/composables/useCurrentUrl';
import { useResource } from '~/composables/useResource';

// Has to list the values of typePaths, any other address is not a resource page
definePageMeta({ path: '/:variant(maps|models|resources)/:id' });

const route = useRoute();

const type = (Object.keys(typePaths) as VariantType[]).find((key) => typePaths[key] === route.params.variant)!;
const label = typeLabels[type];

const { data, error } = await useResource(computed(() => route.params.id as string));

if (error.value || data.value?.type !== type) {
  // The same address with another type never existed
  const isRemoved = error.value?.statusCode === 410 && (error.value.data as { type?: string } | undefined)?.type === type;
  if (isRemoved) throw createError({ statusCode: 410, statusMessage: `${label} removed`, fatal: true });

  const status = error.value?.statusCode === 410 ? 404 : (error.value?.statusCode ?? 404);
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? `${label} not found` : `Could not load ${type}`,
    fatal: true,
  });
}

await useCurrentUrl(data.value);

/** The files of some models can't be shown, which is only known once they are loaded */
const isSceneEmpty = ref(false);
// Whoever sees it in 3D also has the files, so it needs the same permissions as the download
const canSeeFiles = computed(() => data.value.isDownloadable || data.value.canEdit);
// Some old uploads have no file
const canBrowse = computed(() => canSeeFiles.value && data.value.versions?.length > 0);
const hasScene = computed(() => type !== 'resource' && !isSceneEmpty.value && canBrowse.value);

/** The media already shows how it looks */
const hasMedia = computed(() => hasScene.value || Boolean(data.value.videoID) || Boolean(data.value.galleryUrls?.length));

/** Only maps have a gamemode */
const getParents = () => {
  const { gamemode } = data.value;
  const typeLink = { label: typePlurals[type], to: { path: '/search', query: { variant: type } } };
  const gamemodeLabel = gamemodeLabels[gamemode as keyof typeof gamemodeLabels];

  return gamemodeLabel ? [typeLink, { label: gamemodeLabel, to: { path: '/search', query: { variant: type, gamemode } } }] : [typeLink];
};

useResourceSeo(data.value, label);
useBreadcrumbs(getParents(), data.value.name);
useViewCounter(data.value);
</script>
<template>
  <AppBackdrop :resource="data" />
  <!-- Keeps the z-index of the video below the header and menus -->
  <UContainer class="isolate">
    <div class="flex flex-col items-start gap-4 lg:grid lg:grid-cols-12 lg:gap-x-6">
      <div class="flex min-w-0 flex-col gap-4 max-lg:w-full md:py-4 lg:col-span-8 xl:col-span-9">
        <ResourceReviewBar />
        <PageResourceVotes v-if="type === 'map'" :resource-id="data.id" />

        <PageResourceMedia :resource="data" :has-scene="hasScene" @empty="isSceneEmpty = true" />

        <PageResourceHeader v-model="data" :has-thumbnail="!hasMedia" />
        <PageResourceDescription :resource="data" />
        <PageResourceComments v-if="data.hasCommentsEnabled" :resource-id="data.id" />
      </div>

      <div class="top-(--ui-header-height) flex flex-col gap-4 max-lg:w-full md:py-4 lg:sticky lg:col-span-4 xl:col-span-3">
        <PageResourceDownload :resource="data" />
        <UButton
          v-if="canBrowse"
          :to="`/${route.params.variant}/${route.params.id}/files`"
          rel="nofollow"
          icon="fas:folder-open"
          label="Browse files"
          color="neutral"
          size="lg"
          class="justify-center"
        />
        <PageResourceDataCard />
        <PageResourceMostUsedObjects v-if="type === 'map'" />
        <!-- Appears later and would push down the objects -->
        <PageResourceModelMatches v-if="type !== 'resource'" :resource="data" />
        <PageResourceSimilar :resource="data" />
      </div>
    </div>
  </UContainer>
</template>
