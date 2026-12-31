<script lang="ts" setup>
const MAX_AUTHORS = 8;

defineProps<{ hasThumbnail?: boolean }>();
const data = defineModel<any>({ required: true });

const showAllAuthors = ref(false);
const hasManyAuthors = computed(() => data.value.authors.length > MAX_AUTHORS);
// The button needs the space of the last one
const shownAuthorCount = computed(() => (hasManyAuthors.value && !showAllAuthors.value ? MAX_AUTHORS - 1 : data.value.authors.length));
const hiddenAuthorCount = computed(() => data.value.authors.length - shownAuthorCount.value);
</script>
<template>
  <header class="flex gap-4 max-sm:flex-col sm:items-center sm:gap-6">
    <div v-if="hasThumbnail" class="aspect-video w-full shrink-0 overflow-hidden rounded-lg shadow-lg shadow-black/40 sm:w-64">
      <ResourceThumbnail :resource="data" :width="500" loading="eager" class="size-full object-cover" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-3">
      <div class="flex flex-col gap-1">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 class="min-w-0 text-2xl! leading-tight font-bold wrap-anywhere text-highlighted sm:text-3xl!">{{ data.name }}</h1>
          <ResourceStatus v-if="data.isPrivate || !data.isPublished" :res="data" />
        </div>
        <p v-if="data.description" class="wrap-anywhere text-muted">{{ data.description }}</p>
      </div>

      <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 sm:flex-nowrap">
        <div class="flex min-w-0 flex-wrap items-center gap-2">
          <!-- Hidden authors stay in the page, so search engines still find them -->
          <ResourceAuthor v-for="(author, index) in data.authors" v-show="index < shownAuthorCount" :key="author.id" :author="author" large />
          <button
            v-if="hasManyAuthors"
            type="button"
            class="cursor-pointer rounded-full bg-elevated px-3.5 py-2 text-sm font-medium text-toned transition-colors hover:bg-primary hover:text-white"
            :aria-expanded="showAllAuthors"
            :aria-label="showAllAuthors ? 'Show fewer authors' : `Show ${hiddenAuthorCount} more authors`"
            @click="showAllAuthors = !showAllAuthors"
          >
            {{ showAllAuthors ? 'Show less' : `+${hiddenAuthorCount} more` }}
          </button>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <UButton v-if="data.canEdit" :to="`/studio/content/${data.id}`" label="Edit" icon="fas:pen" color="neutral" class="gap-3 px-5 py-2.5 font-semibold" />
          <!-- Whoever can edit it can also fix the problem -->
          <PageResourceReport v-else :resource="data" />
          <ResourceLikeButton v-model:liked="data.isFavorited" v-model:count="data.favCount" :resource-id="data.id" />
        </div>
      </div>
    </div>
  </header>
</template>
