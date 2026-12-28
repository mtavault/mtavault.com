<script lang="ts" setup>
import type { UploadSummary, VariantType } from '~/utils/resource';

const MIN_LENGTH = 2;
const MAX_RESULTS = 6;

const props = defineProps<{
  /** Finds everything without it */
  type?: VariantType;
}>();
defineSlots<{ default: (props: { upload: UploadSummary }) => any }>();

const { $api } = useNuxtApp();

const search = ref('');
const term = computed(() => search.value.trim());
const results = ref<UploadSummary[]>();
const isLoading = ref(false);
const hasError = ref(false);

const load = async () => {
  const requested = term.value;
  if (requested.length < MIN_LENGTH) return;

  isLoading.value = true;
  hasError.value = false;

  try {
    const { data } = await $api<{ data: UploadSummary[] }>('/resource', { query: { search: requested, type: props.type, limit: MAX_RESULTS } });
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
</script>
<template>
  <div class="flex flex-col gap-2">
    <!-- Enter would save the form around it -->
    <UInput
      v-model="search"
      type="search"
      size="lg"
      icon="fas:magnifying-glass"
      placeholder="Search by name, author or tag..."
      aria-label="Search uploads to add"
      autocomplete="off"
      :loading="isLoading"
      class="w-full"
      :ui="{ leadingIcon: 'size-4' }"
      @keydown.enter.prevent
    />

    <p v-if="hasError" class="text-sm text-error">Could not search. Please try again.</p>
    <p v-else-if="results && !results.length" class="text-sm text-muted">Nothing found.</p>

    <ul v-else-if="results" class="flex flex-col divide-y divide-default rounded-lg border border-default px-3">
      <li v-for="upload in results" :key="upload.id" class="py-2">
        <slot :upload="upload" />
      </li>
    </ul>
  </div>
</template>
