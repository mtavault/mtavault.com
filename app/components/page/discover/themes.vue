<script lang="ts" setup>
type Theme = { tag: string; count: number; cover: { id: string; thumbnail: string | null } | null };

const { $api } = useNuxtApp();

const { data: themes } = await useAsyncData('themes', () => $api<Theme[]>('/discover/themes'));
</script>
<template>
  <section v-if="themes?.length" class="flex flex-col gap-4" aria-label="Maps by Theme">
    <PageDiscoverSectionHeader icon="fas:palette" title="Maps by Theme" />

    <ul class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <li v-for="{ tag, count, cover } in themes" :key="tag">
        <NuxtLink
          :to="{ path: '/search', query: { variant: 'map', tags: tag } }"
          class="group relative isolate flex h-28 flex-col justify-end overflow-hidden rounded-lg border border-default bg-elevated p-4 transition-colors hover:border-accented focus-visible:outline-2 focus-visible:outline-primary sm:h-32"
        >
          <!-- The zoom needs its own element, the thumbnail is already scaled -->
          <div v-if="cover" class="absolute inset-0 -z-10 transition-transform duration-300 group-hover:scale-105">
            <ResourceThumbnail :resource="cover" :width="450" alt="" class="size-full object-cover" />
          </div>
          <div class="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/40 to-black/10" />

          <span class="font-semibold text-white">{{ tag }}</span>
          <span class="text-sm text-white/75 tabular-nums">{{ count.toLocaleString('en-US') }} {{ count === 1 ? 'map' : 'maps' }}</span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
