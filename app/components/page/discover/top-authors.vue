<script lang="ts" setup>
const { $api } = useNuxtApp();

const { data: authors } = await useAsyncData('top-authors', () => $api<any[]>('/discover/top-authors'));
</script>
<template>
  <section v-if="authors?.length" class="flex flex-col gap-4" aria-label="Top Authors This Month">
    <PageDiscoverSectionHeader icon="fas:trophy" title="Top Authors This Month" />

    <ol class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="(author, index) in authors"
        :key="author.id"
        class="relative flex items-center gap-4 rounded-lg border border-default bg-default p-4 transition-colors hover:border-accented hover:bg-elevated"
      >
        <span class="w-4 shrink-0 text-center text-lg font-bold text-muted tabular-nums">{{ index + 1 }}</span>
        <AppAvatar :user-id="author.userId" size="xl" />

        <div class="min-w-0">
          <!-- The link covers the whole entry -->
          <p class="truncate font-semibold text-highlighted">
            <ResourceAuthor :author="author" plain class="after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-primary" />
          </p>
          <p class="text-sm text-muted tabular-nums">
            {{ author.views.toLocaleString('en-US') }} {{ author.views === 1 ? 'view' : 'views' }} · {{ author.uploads.toLocaleString('en-US') }}
            {{ author.uploads === 1 ? 'new upload' : 'new uploads' }}
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>
