<script lang="ts" setup>
const MAX_AUTHORS = 3;

const props = defineProps<{
  authors: any[];
  /** Only the names, separated by commas */
  plain?: boolean;
  /** For lists with their own keyboard control */
  tabindex?: string;
}>();

// The number of hidden authors needs the space of the last one
const shownCount = computed(() => (props.authors.length > MAX_AUTHORS ? MAX_AUTHORS - 1 : MAX_AUTHORS));
const shownAuthors = computed(() => props.authors.slice(0, shownCount.value));
const hiddenAuthors = computed(() => props.authors.slice(shownCount.value).map((author) => author.name));
</script>
<template>
  <!-- The surrounding text cuts off long lists -->
  <span v-if="plain">
    <template v-for="(author, index) in authors" :key="author.id">
      <template v-if="index">, </template>
      <ResourceAuthor :author="author" plain :tabindex="tabindex" class="relative z-20" />
    </template>
  </span>

  <!-- For cards, where the authors have to be above the link overlay -->
  <div v-else-if="authors.length" class="flex min-w-0 items-center gap-1 text-sm text-muted">
    by
    <ResourceAuthor v-for="author in shownAuthors" :key="author.id" :author="author" :tabindex="tabindex" class="relative z-60" />
    <span
      v-if="hiddenAuthors.length"
      class="relative z-60 shrink-0 rounded-full bg-elevated px-2.5 py-0.5 text-xs font-medium text-muted"
      :title="hiddenAuthors.join(', ')"
      :aria-label="`and ${hiddenAuthors.length} more`"
    >
      +{{ hiddenAuthors.length }}
    </span>
  </div>
</template>
