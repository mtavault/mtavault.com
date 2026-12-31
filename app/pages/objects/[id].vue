<script lang="ts" setup>
import { useBreadcrumbs } from '~/composables/useBreadcrumbs';
import { formatCount } from '~/utils/format';
import { typeIcons, typePlurals } from '~/utils/resource';

type ObjectUsage = { id: number; maps: number; amount: number; pairs: { id: number; maps: number }[] };
type ResourceList = { total: number; data: any[] };

const LIST_SIZE = 12;

definePageMeta({ path: '/objects/:id(\\d{1,5})', key: (route) => route.path });

const { $api } = useNuxtApp();
const route = useRoute();
const img = useImage();

const id = Number(route.params.id);

const getMostViewed = (query: Record<string, unknown>) => $api<ResourceList>('/resource', { query: { ...query, sortBy: 'views', sortOrder: 'desc', limit: LIST_SIZE } });

const { data, error } = await useAsyncData(`object-${id}`, async () => {
  const [usage, maps, models, { getModelName }] = await Promise.all([
    $api<ObjectUsage>(`/object/${id}`),
    getMostViewed({ type: 'map', usedObject: id }),
    getMostViewed({ type: 'model', objectId: id }),
    // Large, so the page only gets the names it needs
    import('~/utils/game/model-name'),
  ]);

  return { ...usage, name: getModelName(id), pairs: usage.pairs.map((pair) => ({ ...pair, name: getModelName(pair.id) })), mapList: maps, modelList: models };
});

// Maps can contain ids that don't exist in the game, these have a page as long as they are used
if (error.value || !data.value || (!data.value.name && !data.value.maps)) {
  const status = error.value?.statusCode ?? 404;

  throw createError({ statusCode: status, statusMessage: status === 404 ? 'Object not found' : 'Could not load this object', fatal: true });
}

const { maps, amount, pairs, mapList, modelList } = data.value;
const name = data.value.name ?? `Object ${id}`;

const description = maps
  ? `${name} (id ${id}) is used in ${formatCount(maps, 'map')} on mtavault. See how other mappers use it and which objects go with it.`
  : `${name} (id ${id}) in GTA San Andreas.`;
const image = `/.objects/${id}.webp`;

useBreadcrumbs([{ label: typePlurals.model, to: { path: '/search', query: { variant: 'model' } } }], name);

useSeoMeta({
  title: `${name} (${id})`,
  ogTitle: `${name} (${id})`,
  description,
  ogDescription: description,
  ogImage: img(image, {}, { provider: 'cdn' }),
  // Thousands of objects have nothing to show
  robots: maps || modelList.total ? undefined : 'noindex',
});
</script>
<template>
  <AppBackdrop :resource="mapList.data[0]" />
  <UContainer>
    <div class="flex flex-col gap-10 py-8">
      <header class="flex flex-wrap items-center gap-5">
        <div class="size-28 shrink-0 overflow-hidden rounded-lg border border-default bg-elevated sm:size-36">
          <NuxtImg :src="image" provider="cdn" class="size-full scale-150 object-cover" width="300" height="300" alt="" />
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-3">
          <h1 class="text-3xl! font-bold wrap-anywhere text-highlighted sm:text-4xl!">{{ name }}</h1>

          <p class="flex flex-wrap items-center gap-2 text-sm text-toned tabular-nums">
            <span>id {{ id }}</span>
            <template v-if="maps">
              <span aria-hidden="true">•</span>
              <span>in {{ formatCount(maps, 'map') }}</span>
              <span aria-hidden="true">•</span>
              <span>placed {{ formatCount(amount, 'time') }}</span>
            </template>
          </p>

          <UButton
            :to="`https://dev.prineside.com/en/gtasa_samp_model_id/model/${id}`"
            target="_blank"
            external
            label="View on Prineside"
            trailing-icon="fas:arrow-up-right-from-square"
            color="neutral"
            size="sm"
            class="self-start"
            :ui="{ trailingIcon: 'size-3' }"
          />
        </div>
      </header>

      <PageDiscoverCardRow v-if="mapList.data.length" :icon="typeIcons.map" title="Maps With This Object" :items="mapList.data">
        <template #actions>
          <UButton
            label="View all"
            :to="{ path: '/search', query: { variant: 'map', object: String(id) } }"
            trailing-icon="fas:arrow-right"
            color="neutral"
            variant="link"
            size="sm"
            class="px-0"
            :aria-label="`View all maps with ${name}`"
          />
        </template>

        <template #default="{ item }"><ResourceCardVertical :res="item" /></template>
      </PageDiscoverCardRow>
      <UEmpty v-else :icon="typeIcons.map" title="No maps yet" description="No map on mtavault uses this object. Yours could be the first." />

      <section v-if="pairs.length" class="flex flex-col gap-4" aria-label="Often Used Together">
        <PageDiscoverSectionHeader icon="fas:cubes" title="Often Used Together" />

        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          <li v-for="pair in pairs" :key="pair.id" class="min-w-0">
            <NuxtLink
              :to="`/objects/${pair.id}`"
              class="flex h-full flex-col overflow-hidden rounded-lg border border-default bg-elevated transition-colors hover:border-accented focus-visible:outline-2 focus-visible:outline-primary"
            >
              <div class="aspect-square overflow-hidden">
                <NuxtImg :src="`/.objects/${pair.id}.webp`" provider="cdn" class="size-full scale-150 object-cover" width="300" height="300" loading="lazy" alt="" />
              </div>

              <div class="relative flex flex-col gap-0.5 bg-elevated p-3">
                <span class="truncate text-sm font-medium text-highlighted">{{ pair.name ?? 'Unknown' }}</span>
                <span class="text-xs text-muted tabular-nums">id {{ pair.id }} • {{ formatCount(pair.maps, 'shared map') }}</span>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <PageDiscoverCardRow v-if="modelList.data.length" :icon="typeIcons.model" title="Models That Replace It" :items="modelList.data">
        <template #actions>
          <UButton
            label="View all"
            :to="{ path: '/search', query: { variant: 'model', model: String(id) } }"
            trailing-icon="fas:arrow-right"
            color="neutral"
            variant="link"
            size="sm"
            class="px-0"
            :aria-label="`View all models that replace ${name}`"
          />
        </template>

        <template #default="{ item }"><ResourceCardVertical :res="item" /></template>
      </PageDiscoverCardRow>
    </div>
  </UContainer>
</template>
