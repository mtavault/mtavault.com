<script lang="ts" setup>
import type { TopAuthor } from '~/utils/discover';

defineProps<{ author: TopAuthor; place: number }>();
</script>
<template>
  <article class="group relative isolate flex items-center gap-3 overflow-hidden rounded-lg border border-default bg-(--surface-solid) p-3 transition-colors hover:border-accented">
    <!-- Cover, fades into the row -->
    <div class="absolute inset-y-0 right-0 -z-10 w-1/2 overflow-hidden mask-l-from-0% mask-l-to-100% opacity-50 transition-opacity group-hover:opacity-80">
      <ResourceThumbnail :resource="author.highlight" :width="450" alt="" class="size-full object-cover" />
    </div>

    <span class="w-5 shrink-0 text-center font-bold text-muted tabular-nums">{{ place }}</span>
    <AppAvatar :user-id="author.userId" size="lg" class="shrink-0" />

    <div class="min-w-0">
      <h3 class="truncate text-base! leading-tight font-semibold text-highlighted">
        <!-- The link covers the whole row -->
        <ResourceAuthor
          :author="author"
          plain
          class="after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
        />
      </h3>
      <PageDiscoverTopAuthorStats :author="author" />
    </div>
  </article>
</template>
