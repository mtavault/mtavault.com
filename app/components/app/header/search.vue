<script lang="ts" setup>
import { MIN_SEARCH_LENGTH, useUserSearch } from '~/composables/useUserSearch';
import type { FoundUser } from '~/utils/award';
import { formatCount } from '~/utils/format';

const MAX_SUGGESTIONS = 6;
const MAX_USERS = 3;

const { $api } = useNuxtApp();
const route = useRoute();
const searchUsers = useUserSearch();

const wrapper = useTemplateRef('wrapper');
const listId = useId();

const search = ref('');
const term = computed(() => search.value.trim());
const result = ref<{ term: string; users: FoundUser[]; items: any[]; total: number }>();
const isOpen = ref(false);
const isLoading = ref(false);
// Index of the entry picked with the arrow keys: users, uploads and "Show all"
const active = ref(-1);

const isVisible = computed(() => isOpen.value && term.value.length >= MIN_SEARCH_LENGTH && !!result.value);
const userCount = computed(() => result.value?.users.length ?? 0);
const showAllIndex = computed(() => userCount.value + (result.value?.items.length ?? 0));
const optionCount = computed(() => (result.value?.items.length ? showAllIndex.value + 1 : userCount.value));

const loadSuggestions = async () => {
  const requested = term.value;
  if (requested.length < MIN_SEARCH_LENGTH || result.value?.term === requested) {
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  try {
    const [{ data, total }, users] = await Promise.all([$api<{ data: any[]; total: number }>('/resource', { query: { search: requested, limit: MAX_SUGGESTIONS } }), searchUsers(requested)]);
    // Skip answers that arrive after the text has changed
    if (requested === term.value) result.value = { term: requested, users: users.slice(0, MAX_USERS), items: data, total };
  } catch {
    // Suggestions are optional, the search itself still works
    if (requested === term.value) result.value = undefined;
  } finally {
    if (requested === term.value) isLoading.value = false;
  }
};

watch(term, () => {
  active.value = -1;
  if (term.value.length < MIN_SEARCH_LENGTH) result.value = undefined;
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
      <div v-if="isVisible" class="absolute top-full right-0 mt-3 w-96 rounded-lg border border-accented bg-(--surface-solid) p-1 shadow-xl shadow-black/50">
        <ul :id="listId" role="listbox" aria-label="Suggestions">
          <li v-for="(user, index) in result?.users" :id="`${listId}-${index}`" :key="user.userId" role="option" :aria-selected="active === index" @mouseenter="active = index">
            <AppHeaderSearchUser :user="user" tabindex="-1" :class="{ 'bg-elevated': active === index }" @click="close" />
          </li>

          <template v-if="result?.items.length">
            <li v-if="userCount" role="presentation" class="my-1 border-t border-default" />
            <li
              v-for="(item, index) in result.items"
              :id="`${listId}-${userCount + index}`"
              :key="item.id"
              role="option"
              :aria-selected="active === userCount + index"
              @mouseenter="active = userCount + index"
            >
              <ResourceCardCompact :res="item" tabindex="-1" :class="{ 'bg-elevated': active === userCount + index }" @click="close" />
            </li>
            <li
              :id="`${listId}-${showAllIndex}`"
              role="option"
              :aria-selected="active === showAllIndex"
              class="mt-1 cursor-pointer rounded-md px-3 py-2 text-sm text-primary"
              :class="{ 'bg-elevated': active === showAllIndex }"
              @mouseenter="active = showAllIndex"
              @click="showAll"
            >
              Show all {{ formatCount(result.total, 'upload') }}
            </li>
          </template>
        </ul>
        <p v-if="!optionCount" class="px-3 py-2 text-sm text-muted">Nothing found</p>
      </div>
    </Transition>
  </form>
</template>
