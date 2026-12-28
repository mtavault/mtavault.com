<script lang="ts" setup>
import type { UploadAuthor } from '~/composables/useResourceUpload';

const authors = defineModel<UploadAuthor[]>({ required: true });

const { $api } = useNuxtApp();

const search = ref('');

const term = computed(() => search.value.trim());

const {
  data: result,
  error,
  execute: runSearch,
  clear: clearSearch,
} = useAsyncData(
  'author-search',
  async () => {
    const searched = term.value;

    return { term: searched, authors: await $api<UploadAuthor[]>('/author/search', { query: { search: searched } }) };
  },
  { immediate: false, server: false, default: () => ({ term: '', authors: [] as UploadAuthor[] }) },
);

const isSearching = computed(() => !error.value && result.value.term !== term.value);

// The last result stays visible while typing, but only what still matches
const items = computed(() => result.value.authors.filter(({ name }) => name.toLowerCase().includes(term.value.toLowerCase())).map(({ id, name }) => ({ id, name })));

// A new name can be similar to an existing one. Only known after the search, the author could exist otherwise.
const createItem = computed(() => (isSearching.value || error.value ? false : 'always'));

const emptyText = computed(() => {
  if (!term.value) return 'Type to search for authors';

  if (error.value) return 'The search failed. Please try again.';

  return isSearching.value ? 'Searching...' : 'No author with this name';
});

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
    :create-item="createItem"
    :loading="isSearching"
    placeholder="Search or add a name..."
    size="lg"
    class="w-full"
    @create="addNew"
  >
    <template #empty>{{ emptyText }}</template>
  </UInputMenu>
</template>
