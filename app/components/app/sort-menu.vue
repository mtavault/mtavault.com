<script lang="ts" setup>
import type { DropdownMenuItem } from '@nuxt/ui';

type Option = { label: string; value: string };

const props = defineProps<{
  options: Option[];
  /** Has its own list next to the others */
  group?: { label: string; icon: string; options: Option[] };
}>();

const sort = defineModel<string>({ required: true });

const groupOption = computed(() => props.group?.options.find((option) => option.value === sort.value));
const label = computed(() => (groupOption.value ?? props.options.find((option) => option.value === sort.value))?.label ?? 'Sort by');

const toItem = ({ label, value }: Option): DropdownMenuItem => ({
  label,
  type: 'checkbox',
  checked: sort.value === value,
  onSelect: () => (sort.value = value),
});

const items = computed<DropdownMenuItem[]>(() => [
  ...props.options.map(toItem),
  ...(props.group ? [{ label: props.group.label, active: !!groupOption.value, children: props.group.options.map(toItem) }] : []),
]);
</script>
<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }" :ui="{ content: 'min-w-40', itemTrailingIcon: 'size-3.5' }">
    <UButton
      color="neutral"
      variant="ghost"
      size="lg"
      :icon="groupOption ? group?.icon : 'fas:arrow-down-wide-short'"
      trailing-icon="fas:chevron-down"
      :aria-label="`Sort by ${groupOption ? `${group?.label.toLowerCase()}, ` : ''}${label}`"
      :ui="{ base: 'text-sm', leadingIcon: 'size-4 text-muted', trailingIcon: 'size-3.5 text-muted max-[374px]:hidden' }"
      class="font-medium whitespace-nowrap max-sm:px-1.5"
    >
      <!-- The icon says it on phones, where there is no room for the word -->
      <span
        ><span v-if="groupOption" class="max-sm:hidden">{{ group?.label }}: </span>{{ label }}</span
      >
    </UButton>
  </UDropdownMenu>
</template>
