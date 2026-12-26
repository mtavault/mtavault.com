<script lang="ts" setup>
import type { UploadAuthor } from '~/composables/useResourceUpload';

const authors = defineModel<UploadAuthor[]>({ required: true });

const { $api } = useNuxtApp();

const search = ref('');

const {
  data: matches,
  status,
  execute: runSearch,
  clear: clearSearch,
} = useAsyncData('author-search', () => $api<UploadAuthor[]>('/author/search', { query: { search: search.value.trim() } }), { immediate: false, server: false, default: () => [] });

const items = computed(() => matches.value.map(({ id, name }) => ({ id, name })));

watchDebounced(
  search,
  (value) => {
    if (value.trim()) runSearch();
    else clearSearch();
  },
  { debounce: 300 },
);

// The entry to add a new name is only a text
const getName = (author?: UploadAuthor | string) => (typeof author === 'string' ? author : author?.name)?.toLowerCase();
const isSame = (a?: UploadAuthor | string, b?: UploadAuthor | string) => getName(a) === getName(b);

const addNew = (value: string) => {
  const author = { id: null, name: value.trim() };
  search.value = '';
  if (!author.name || authors.value.some((entry) => isSame(entry, author))) return;

  authors.value = [...authors.value, author];
};
</script>
<template>
  <UInputMenu
    v-model="authors"
    v-model:search-term="search"
    :items="items"
    label-key="name"
    :by="isSame"
    multiple
    ignore-filter
    create-item
    :loading="status === 'pending'"
    placeholder="Search or add a name..."
    size="lg"
    class="w-full"
    @create="addNew"
  >
    <template #empty>{{ search.trim() ? 'No author with this name' : 'Type to search for authors' }}</template>
  </UInputMenu>
</template>
