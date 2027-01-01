<script lang="ts" setup>
defineProps<{ items: { value: string; label: string; /** Color of a dot before the label */ dot?: string }[] }>();

const value = defineModel<string>();
</script>
<template>
  <!-- All options are visible at once, a menu would hide them behind another click -->
  <URadioGroup
    v-model="value"
    :items="items"
    variant="card"
    indicator="hidden"
    orientation="horizontal"
    size="lg"
    class="mt-2"
    :ui="{ fieldset: 'flex-wrap gap-2', item: 'cursor-pointer bg-elevated px-3.5 py-2 hover:bg-accented has-data-[state=checked]:bg-primary/25', label: 'cursor-pointer' }"
  >
    <template #label="{ item }">
      <span class="flex items-center gap-2">
        <span v-if="item.dot" class="size-2 shrink-0 rounded-full" :class="item.dot" />
        {{ item.label }}
      </span>
    </template>
  </URadioGroup>
</template>
