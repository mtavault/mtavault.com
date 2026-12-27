<script lang="ts" setup>
import { MAX_TAG_LENGTH, isValidTag, getTagKey } from '~/utils/resource-form';

const props = defineProps<{
  /** The existing tags this user can pick */
  tags: string[];
}>();
const selected = defineModel<string[]>({ required: true });

const search = ref('');

const name = computed(() => search.value.trim().replace(/\s+/g, ' '));

// New tags are part of the list too, so they can be found and removed again
const items = computed(() => [...new Set([...props.tags, ...selected.value])]);

// Only offered if there is no such tag yet, no matter how it is written
const createItem = computed(() => (isValidTag(name.value) && !items.value.some((tag) => getTagKey(tag) === getTagKey(name.value)) ? 'always' : false));

const emptyText = computed(() => (name.value && !isValidTag(name.value) ? `Use up to ${MAX_TAG_LENGTH} letters, numbers and spaces` : 'No tag with this name'));

const addNew = () => {
  selected.value = [...selected.value, name.value];
  search.value = '';
};
</script>
<template>
  <UInputMenu v-model="selected" v-model:search-term="search" :items="items" multiple :create-item="createItem" placeholder="Search or add a tag..." size="lg" class="w-full" @create="addNew">
    <template #empty>{{ emptyText }}</template>
  </UInputMenu>
</template>
