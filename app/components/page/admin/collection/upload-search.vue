<script lang="ts" setup>
import type { CollectionUpload, EditableItem } from '~/utils/collection';

const MIN_LENGTH = 2;
const MAX_RESULTS = 6;

defineProps<{ disabled?: boolean }>();

const items = defineModel<EditableItem[]>({ required: true });

const { $api } = useNuxtApp();

const search = ref('');
const term = computed(() => search.value.trim());
const results = ref<CollectionUpload[]>();
const isLoading = ref(false);
const hasError = ref(false);

const load = async () => {
  const requested = term.value;
  if (requested.length < MIN_LENGTH) return;

  isLoading.value = true;
  hasError.value = false;

  try {
    const { data } = await $api<{ data: CollectionUpload[] }>('/resource', { query: { search: requested, limit: MAX_RESULTS } });
    // Skip answers that arrive after the text has changed
    if (requested === term.value) results.value = data;
  } catch {
    if (requested === term.value) hasError.value = true;
  }

  if (requested === term.value) isLoading.value = false;
};

watch(term, () => {
  if (term.value.length >= MIN_LENGTH) return;

  results.value = undefined;
  isLoading.value = false;
  hasError.value = false;
});
watchDebounced(term, load, { debounce: 250, maxWait: 1000 });

/** Results that are already picked come with their item, so the note can be written right here */
const rows = computed(() => results.value?.map((upload) => ({ upload, item: items.value.find((item) => item.resource.id === upload.id) })));

const searchInput = useTemplateRef('searchInput');
const getNoteId = (upload: CollectionUpload) => `search-note-${upload.id}`;

const add = async (upload: CollectionUpload) => {
  items.value = [...items.value, { note: '', isHidden: false, resource: upload }];

  await nextTick();
  document.getElementById(getNoteId(upload))?.focus();
};

/** The old text is selected, so typing starts the next search */
const focusSearch = () => searchInput.value?.inputRef?.select();
</script>
<template>
  <div class="flex flex-col gap-2">
    <!-- Enter would save the form around it -->
    <UInput
      ref="searchInput"
      v-model="search"
      type="search"
      size="lg"
      icon="fas:magnifying-glass"
      placeholder="Search by name, author or tag..."
      aria-label="Search uploads to add"
      autocomplete="off"
      :loading="isLoading"
      :disabled="disabled"
      class="w-full"
      :ui="{ leadingIcon: 'size-4' }"
      @keydown.enter.prevent
    />

    <p v-if="hasError" class="text-sm text-error">Could not search. Please try again.</p>
    <p v-else-if="rows && !rows.length" class="text-sm text-muted">Nothing found.</p>

    <ul v-else-if="rows" class="flex flex-col divide-y divide-default rounded-lg border border-default px-3">
      <li v-for="{ upload, item } in rows" :key="upload.id" class="flex flex-col gap-2 py-2">
        <PageAdminCollectionUploadRow :upload="upload">
          <UButton
            :label="item ? 'Added' : 'Add'"
            :icon="item ? 'fas:check' : 'fas:plus'"
            color="neutral"
            size="sm"
            :disabled="disabled || !!item"
            :aria-label="item ? `${upload.name} is added` : `Add ${upload.name}`"
            @click="add(upload)"
          />
        </PageAdminCollectionUploadRow>

        <PageAdminCollectionNoteInput v-if="item" :id="getNoteId(upload)" v-model="item.note" :name="upload.name" @keydown.enter="focusSearch" />
      </li>
    </ul>
  </div>
</template>
