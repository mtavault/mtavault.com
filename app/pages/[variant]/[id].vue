<script lang="ts" setup>
import { useResourceSeo } from '~/composables/useResourceSeo';
import { useViewCounter } from '~/composables/useViewCounter';
import { typeLabels, typePaths, type VariantType } from '~/utils/resource';
import { useResource } from '~/composables/useResource';

// Has to list the values of typePaths, any other address is not a resource page
definePageMeta({ path: '/:variant(maps|models|resources)/:id' });

const route = useRoute();

const type = (Object.keys(typePaths) as VariantType[]).find((key) => typePaths[key] === route.params.variant)!;
const label = typeLabels[type];

const { data, error } = await useResource(computed(() => route.params.id as string));

if (error.value || data.value?.type !== type) {
  const status = error.value?.statusCode ?? 404;
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? `${label} not found` : `Could not load ${type}`,
    fatal: true,
  });
}

/** The files of some models can't be shown, which is only known once they are loaded */
const isSceneEmpty = ref(false);
// Whoever sees it in 3D also has the files, so it needs the same permissions as the download
const hasScene = computed(() => type === 'model' && !isSceneEmpty.value && (data.value.isDownloadable || data.value.canEdit));

useResourceSeo(data.value, label);
useViewCounter(data.value);
</script>
<template>
  <AppBackdrop :resource="data" />
  <!-- Keeps the z-index of the video below the header and menus -->
  <UContainer class="isolate">
    <div class="flex flex-col items-start gap-4 lg:grid lg:grid-cols-12 lg:gap-x-6">
      <div class="flex min-w-0 flex-col gap-4 max-lg:w-full md:py-4 lg:col-span-8 xl:col-span-9">
        <ResourceReviewBar />

        <PageResourceMedia :resource="data" :has-scene="hasScene" @empty="isSceneEmpty = true" />

        <!-- The video or the model already shows how it looks -->
        <PageResourceHeader v-model="data" :has-thumbnail="!hasScene && !data.videoID" />
        <PageResourceDescription :resource="data" />
        <PageResourceComments v-if="data.hasCommentsEnabled" :resource-id="data.id" />
      </div>

      <div class="top-(--ui-header-height) flex flex-col gap-4 max-lg:w-full md:py-4 lg:sticky lg:col-span-4 xl:col-span-3">
        <PageResourceDownload :resource="data" />
        <PageResourceDataCard />
        <PageResourceMostUsedObjects v-if="type === 'map'" />
        <!-- Appears later and would push down the objects -->
        <PageResourceModelMatches v-if="type !== 'resource'" :resource="data" />
        <PageResourceSimilar :resource="data" />
      </div>
    </div>
  </UContainer>
</template>
