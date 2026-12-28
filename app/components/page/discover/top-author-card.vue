<script lang="ts" setup>
import { placeColors, placeLabels } from '~/utils/award';
import type { TopAuthor } from '~/utils/discover';
import { typeIcons } from '~/utils/resource';

const props = defineProps<{ author: TopAuthor; place: number }>();

const GOLD = '#ffc864';
const color = computed(() => placeColors[props.place] ?? GOLD);
</script>
<template>
  <article class="group relative isolate h-full overflow-hidden rounded-lg border border-default bg-(--surface-solid) transition-colors hover:border-accented">
    <div class="relative -z-10 h-28 overflow-hidden lg:h-36">
      <!-- The zoom needs its own element, the thumbnail is already scaled -->
      <div class="size-full transition-transform duration-500 group-hover:scale-105">
        <ResourceThumbnail :resource="author.highlight" :width="450" alt="" class="size-full object-cover" />
      </div>
      <div class="absolute inset-0 bg-linear-to-t from-(--surface-solid) to-transparent to-70%" />
    </div>

    <span class="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold text-black shadow-md shadow-black/40" :style="{ backgroundColor: color }">
      <UIcon v-if="place === 1" name="fas:crown" class="size-3" />
      {{ placeLabels[place] }}
    </span>

    <!-- Above the link of the card, which leads to the author -->
    <ResourceLink
      :id="author.highlight.sfu"
      :type="author.highlight.type"
      :title="author.highlight.name"
      class="absolute top-2.5 right-2.5 z-20 inline-flex max-w-[60%] items-center gap-1.5 rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white transition-colors hover:bg-primary"
    >
      <UIcon :name="typeIcons[author.highlight.type]" class="size-3 shrink-0" />
      <span class="truncate">{{ author.highlight.name }}</span>
    </ResourceLink>

    <div class="-mt-9 flex items-end gap-3 p-4 pt-0">
      <AppAvatar :user-id="author.userId" :width="128" class="size-16 shrink-0 bg-(--surface-solid) text-2xl ring-2" :style="{ '--tw-ring-color': color }" />

      <div class="min-w-0">
        <h3 class="truncate text-lg! leading-tight font-bold text-highlighted">
          <!-- The link covers the whole card -->
          <ResourceAuthor
            :author="author"
            plain
            class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
          />
        </h3>
        <PageDiscoverTopAuthorStats :author="author" />
      </div>
    </div>
  </article>
</template>
