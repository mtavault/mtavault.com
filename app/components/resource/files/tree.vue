<script lang="ts" setup>
import { formatFileSize } from '~/utils/format';
import { getFileKey, getFolderKeys, getZipTree, type ZipFileEntry, type ZipTreeItem } from '~/utils/zip-file';

const props = defineProps<{ files: ZipFileEntry[]; selected?: ZipFileEntry }>();

const emit = defineEmits<{ select: [file: ZipFileEntry] }>();

/** With more files, only the folders of the selected one are open */
const MAX_OPEN_FILES = 50;

const items = computed(() => getZipTree(props.files));
const selectedItem = computed(() => props.selected && { key: getFileKey(props.selected), label: props.selected.path });

const expanded = ref<string[]>([]);

watch(
  () => props.files,
  (files) => (expanded.value = files.length > MAX_OPEN_FILES ? [] : [...new Set(files.flatMap(({ path }) => getFolderKeys(path)))]),
  { immediate: true },
);

watch(
  () => props.selected,
  (file) => {
    if (file) expanded.value = [...new Set([...expanded.value, ...getFolderKeys(file.path)])];
  },
  { immediate: true },
);

// The page decides what is selected, and folders can only be opened
const onSelect = (event: Event, item: ZipTreeItem) => {
  event.preventDefault();
  if (item.file) emit('select', item.file);
};
</script>
<template>
  <UTree
    v-model:expanded="expanded"
    :model-value="selectedItem"
    :items="items"
    :get-key="(item: ZipTreeItem) => item.key"
    size="sm"
    color="neutral"
    expanded-icon="fas:folder-open"
    collapsed-icon="fas:folder"
    trailing-icon="fas:chevron-down"
    aria-label="Files"
    :ui="{ linkLeadingIcon: 'text-muted', linkTrailingIcon: 'size-3 text-muted' }"
    @select="onSelect"
  >
    <template #item-trailing="{ item, expanded: isOpen }">
      <span v-if="item.file" class="text-[0.6875rem] text-dimmed tabular-nums">{{ formatFileSize(item.file.size) }}</span>
      <UIcon v-else name="fas:chevron-down" class="size-3 text-muted transition-transform" :class="{ 'rotate-180': isOpen }" />
    </template>
  </UTree>
</template>
