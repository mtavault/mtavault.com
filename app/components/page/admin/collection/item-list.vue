<script lang="ts" setup>
import type { EditableItem } from '~/utils/collection';

const items = defineModel<EditableItem[]>({ required: true });

/** Only set while the handle is held, otherwise the text of a note could not be selected */
const draggedId = ref<string>();

const move = (from: number, to: number) => {
  if (from === to || !items.value[from] || !items.value[to]) return;

  const list = [...items.value];
  list.splice(to, 0, ...list.splice(from, 1));
  items.value = list;
};

const dragOver = (index: number) => {
  if (!draggedId.value) return;

  move(
    items.value.findIndex((item) => item.resource.id === draggedId.value),
    index,
  );
};

const remove = (id: string) => {
  items.value = items.value.filter((item) => item.resource.id !== id);
};

// Also after a click on the handle that didn't become a drag
useEventListener('pointerup', () => (draggedId.value = undefined));
</script>
<template>
  <ol class="flex flex-col gap-2">
    <li
      v-for="(item, index) in items"
      :key="item.resource.id"
      :draggable="draggedId === item.resource.id"
      class="flex flex-col gap-2 rounded-lg border border-default bg-default p-3 transition-opacity"
      :class="{ 'opacity-50': draggedId === item.resource.id }"
      @dragenter.prevent="dragOver(index)"
      @dragover.prevent
      @drop.prevent
      @dragend="draggedId = undefined"
    >
      <div class="flex items-center gap-2">
        <!-- Dragging doesn't work with touch, the arrows do -->
        <span class="cursor-grab p-1 text-muted pointer-coarse:hidden" title="Drag to move" aria-hidden="true" @pointerdown="draggedId = item.resource.id">
          <UIcon name="fas:grip-vertical" class="block size-4" />
        </span>

        <PageAdminCollectionUploadRow :upload="item.resource" :is-hidden="item.isHidden" class="flex-1">
          <div class="flex shrink-0 gap-1">
            <UButton
              icon="fas:arrow-up"
              color="neutral"
              variant="ghost"
              size="sm"
              title="Move up"
              :aria-label="`Move ${item.resource.name} up`"
              :disabled="index === 0"
              @click="move(index, index - 1)"
            />
            <UButton
              icon="fas:arrow-down"
              color="neutral"
              variant="ghost"
              size="sm"
              title="Move down"
              :aria-label="`Move ${item.resource.name} down`"
              :disabled="index === items.length - 1"
              @click="move(index, index + 1)"
            />
            <UButton icon="fas:xmark" color="error" variant="ghost" size="sm" title="Remove" :aria-label="`Remove ${item.resource.name}`" @click="remove(item.resource.id)" />
          </div>
        </PageAdminCollectionUploadRow>
      </div>

      <PageAdminCollectionNoteInput v-model="item.note" :name="item.resource.name" />
    </li>
  </ol>
</template>
