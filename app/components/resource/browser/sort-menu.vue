<script lang="ts" setup>
import type { DropdownMenuItem } from '@nuxt/ui';

const props = defineProps<{
  hasSearch: boolean;
  /** Uploads that are not online yet have no views */
  hidePopular?: boolean;
}>();

const sort = defineModel<string>({ required: true });

const periods = [
  { label: 'Today', value: 'popular-day' },
  { label: 'This week', value: 'popular-week' },
  { label: 'This month', value: 'popular-month' },
  { label: 'This year', value: 'popular-year' },
  { label: 'All time', value: 'popular' },
];

const orders = computed(() => [
  ...(props.hasSearch ? [{ label: 'Best match', value: 'relevance' }] : []),
  { label: 'Latest', value: 'latest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Name', value: 'name' },
]);

const period = computed(() => periods.find((entry) => entry.value === sort.value));
const label = computed(() => period.value?.label ?? orders.value.find((entry) => entry.value === sort.value)?.label ?? 'Sort by');

const toItem = ({ label, value }: { label: string; value: string }): DropdownMenuItem => ({
  label,
  type: 'checkbox',
  checked: sort.value === value,
  onSelect: () => (sort.value = value),
});

const items = computed<DropdownMenuItem[]>(() => [...orders.value.map(toItem), ...(props.hidePopular ? [] : [{ label: 'Popular', active: !!period.value, children: periods.map(toItem) }])]);
</script>
<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }" :ui="{ content: 'min-w-40', itemTrailingIcon: 'size-3.5' }">
    <UButton
      color="neutral"
      variant="ghost"
      size="lg"
      :icon="period ? 'fas:fire' : 'fas:arrow-down-wide-short'"
      trailing-icon="fas:chevron-down"
      :aria-label="`Sort by ${period ? 'popular, ' : ''}${label}`"
      :ui="{ base: 'text-sm', leadingIcon: 'size-4 text-muted', trailingIcon: 'size-3.5 text-muted max-[374px]:hidden' }"
      class="font-medium whitespace-nowrap max-sm:px-1.5"
    >
      <!-- The fire icon says it on phones, where there is no room for the word -->
      <span><span class="max-sm:hidden" v-if="period">Popular: </span>{{ label }}</span>
    </UButton>
  </UDropdownMenu>
</template>
