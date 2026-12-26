<script lang="ts" setup>
const data = defineModel<any>({ required: true });
</script>
<template>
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
          <div v-if="data.isPrivate || !data.isPublished" class="flex flex-wrap gap-2">
            <UBadge v-if="!data.isPublished" label="Waiting for approval" icon="fas:clock" color="info" variant="soft" class="rounded-full px-2.5" />
            <UBadge v-if="data.isPrivate" label="Private" icon="fas:lock" color="warning" variant="soft" class="rounded-full px-2.5" />
          </div>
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
</template>
