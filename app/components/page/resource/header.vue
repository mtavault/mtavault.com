<script lang="ts" setup>
const MAX_AUTHORS = 8;

const data = defineModel<any>({ required: true });

const compact = (value: number) => Intl.NumberFormat('en-us', { notation: 'compact' }).format(value);
const stats = computed(() => [
  { icon: 'fas:eye', label: 'Views', value: data.value.views || 0 },
  { icon: 'fas:download', label: 'Downloads', value: data.value.downloads || 0 },
]);

const showAllAuthors = ref(false);
const hasManyAuthors = computed(() => data.value.authors.length > MAX_AUTHORS);
// The button needs the space of the last one
const shownAuthorCount = computed(() => (hasManyAuthors.value && !showAllAuthors.value ? MAX_AUTHORS - 1 : data.value.authors.length));
const hiddenAuthorCount = computed(() => data.value.authors.length - shownAuthorCount.value);
</script>
<template>
  <UPageCard variant="naked">
    <div class="flex gap-4 sm:gap-6 items-stretch max-sm:flex-col">
      <!-- Image -->
      <div class="aspect-video w-full sm:w-64 shrink-0 self-start relative overflow-hidden rounded-lg shadow-lg shadow-black/40">
        <ResourceThumbnail :resource="data" :width="500" class="size-full object-cover" />
      </div>
      <!-- Name & Author -->
      <div class="flex min-w-0 flex-col gap-2 justify-between">
        <div class="flex flex-col gap-2">
          <h2 class="text-highlighted font-bold leading-tight wrap-break-word">{{ data.name }}</h2>
          <div v-if="data.isPrivate || !data.isPublished" class="flex flex-wrap gap-2">
            <UBadge v-if="!data.isPublished" label="Waiting for approval" icon="fas:clock" color="info" variant="soft" class="rounded-full px-2.5" />
            <UBadge v-if="data.isPrivate" label="Private" icon="fas:lock" color="warning" variant="soft" class="rounded-full px-2.5" />
          </div>
          <div class="text-sm text-muted z-60 flex flex-wrap items-center gap-1">
            by
            <!-- Hidden authors stay in the page, so search engines still find them -->
            <ResourceAuthor v-for="(author, index) in data.authors" v-show="index < shownAuthorCount" :key="author.id" :author="author" class="z-60" />
            <button
              v-if="hasManyAuthors"
              type="button"
              class="z-60 cursor-pointer rounded-full bg-elevated px-2.5 py-1 text-xs font-medium text-toned transition-colors hover:bg-primary hover:text-white"
              :aria-expanded="showAllAuthors"
              :aria-label="showAllAuthors ? 'Show fewer authors' : `Show ${hiddenAuthorCount} more authors`"
              @click="showAllAuthors = !showAllAuthors"
            >
              {{ showAllAuthors ? 'Show less' : `+${hiddenAuthorCount} more` }}
            </button>
            <span class="ml-1 whitespace-nowrap">
              • <time class="ml-1" :datetime="data.createdAt">{{ new Date(data.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric', day: 'numeric', timeZone: 'UTC' }) }}</time>
            </span>
          </div>
        </div>

        <!-- Description -->
        <p class="text-sm text-muted" v-if="data.description">{{ data.description }}</p>
      </div>

      <div class="flex items-center justify-between gap-4 sm:ml-auto sm:flex-col sm:items-end">
        <!-- Like Button -->
        <ResourceLikeButton :resource-id="data.id" v-model:liked="data.isFavorited" v-model:count="data.favCount" />

        <!-- Stats -->
        <dl class="flex gap-4 text-sm text-muted tabular-nums">
          <div v-for="stat in stats" :key="stat.label" class="flex items-center gap-1.5" :title="`${stat.value.toLocaleString('en-US')} ${stat.label.toLowerCase()}`">
            <dt>
              <UIcon :name="stat.icon" class="block size-4" />
              <span class="sr-only">{{ stat.label }}</span>
            </dt>
            <dd class="font-medium text-highlighted">{{ compact(stat.value) }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </UPageCard>
</template>
