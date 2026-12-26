<script lang="ts" setup>
const MIN_LENGTH = 2;
const MAX_SUGGESTIONS = 6;

const { $api } = useNuxtApp();
const route = useRoute();

const wrapper = useTemplateRef('wrapper');
const listId = useId();

const search = ref('');
const term = computed(() => search.value.trim());
const result = ref<{ term: string; items: any[]; total: number }>();
const isOpen = ref(false);
const isLoading = ref(false);
// Index of the entry picked with the arrow keys, the last one is "Show all results"
const active = ref(-1);

const isVisible = computed(() => isOpen.value && term.value.length >= MIN_LENGTH && !!result.value);
const optionCount = computed(() => (result.value?.items.length ? result.value.items.length + 1 : 0));

const loadSuggestions = async () => {
  const requested = term.value;
  if (requested.length < MIN_LENGTH || result.value?.term === requested) {
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  try {
    const { data, total } = await $api<{ data: any[]; total: number }>('/resource', { query: { search: requested, limit: MAX_SUGGESTIONS } });
    // Skip answers that arrive after the text has changed
    if (requested === term.value) result.value = { term: requested, items: data, total };
  } catch {
    // Suggestions are optional, the search itself still works
    if (requested === term.value) result.value = undefined;
  } finally {
    if (requested === term.value) isLoading.value = false;
  }
};

watch(term, () => {
  active.value = -1;
  if (term.value.length < MIN_LENGTH) result.value = undefined;
});
watchDebounced(term, loadSuggestions, { debounce: 200, maxWait: 1000 });

const close = () => {
  isOpen.value = false;
  active.value = -1;
};
onClickOutside(wrapper, close);

watch(
  () => route.fullPath,
  () => {
    close();
    search.value = '';
  },
);

const showAll = () => navigateTo({ path: '/search', query: term.value ? { search: term.value } : {} });

const submit = () => {
  const option = isVisible.value && active.value >= 0 ? document.getElementById(`${listId}-${active.value}`) : null;
  if (option) (option.querySelector('a') ?? option).click();
  else showAll();
};

const move = (step: number) => {
  isOpen.value = true;
  if (!isVisible.value || !optionCount.value) return;
  // -1 is the text field itself
  const count = optionCount.value + 1;
  active.value = ((active.value + 1 + step + count) % count) - 1;
};
</script>
<template>
  <form ref="wrapper" role="search" class="relative" @submit.prevent="submit">
    <UInput
      v-model="search"
      type="search"
      size="lg"
      icon="fas:magnifying-glass"
      placeholder="Search..."
      aria-label="Search"
      role="combobox"
      aria-autocomplete="list"
      autocomplete="off"
      :aria-expanded="isVisible"
      :aria-controls="listId"
      :aria-activedescendant="active >= 0 ? `${listId}-${active}` : undefined"
      :loading="isLoading"
      class="w-56 2xl:w-72"
      :ui="{ base: 'placeholder:text-muted', leadingIcon: 'size-4 text-muted' }"
      @focus="isOpen = true"
      @input="isOpen = true"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.esc.prevent="close"
      @keydown.tab="close"
    />

    <Transition name="fade">
      <div v-if="isVisible" class="absolute top-full right-0 mt-2 w-96 rounded-lg border border-accented bg-(--surface-solid) p-1 shadow-xl shadow-black/50">
        <ul :id="listId" role="listbox" aria-label="Suggestions">
          <template v-if="result?.items.length">
            <li v-for="(item, index) in result.items" :id="`${listId}-${index}`" :key="item.id" role="option" :aria-selected="active === index" @mouseenter="active = index">
              <ResourceLink :id="item.sfu || item.id" :type="item.type" tabindex="-1" class="flex items-center gap-3 rounded-md p-1.5" :class="{ 'bg-elevated': active === index }" @click="close">
                <div class="aspect-video w-20 shrink-0 overflow-hidden rounded-md">
                  <ResourceThumbnail :id="item.id" :width="160" alt="" class="size-full scale-125 object-cover" />
                </div>
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-highlighted">{{ item.name }}</p>
                  <p class="truncate text-xs text-muted">by {{ item.authors.map((author: any) => author.name).join(', ') }}</p>
                </div>
              </ResourceLink>
            </li>
            <li
              :id="`${listId}-${result.items.length}`"
              role="option"
              :aria-selected="active === result.items.length"
              class="mt-1 cursor-pointer rounded-md px-3 py-2 text-sm text-primary"
              :class="{ 'bg-elevated': active === result.items.length }"
              @mouseenter="active = result.items.length"
              @click="showAll"
            >
              Show all {{ result.total.toLocaleString('en-US') }} results
            </li>
          </template>
        </ul>
        <p v-if="!result?.items.length" class="px-3 py-2 text-sm text-muted">Nothing found</p>
      </div>
    </Transition>
  </form>
</template>
