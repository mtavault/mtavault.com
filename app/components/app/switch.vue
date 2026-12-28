<script lang="ts" setup>
type Item = {
  value: string;
  label: string;
  icon?: string;
  /** Switches by opening another address */
  to?: string | object;
};

defineProps<{
  items: Item[];
  /** What is switched, for screen readers */
  label: string;
  /** For headings with other controls next to it */
  isSmall?: boolean;
}>();

const value = defineModel<string>({ required: true });

const NuxtLink = resolveComponent('NuxtLink');

/** Links only show the page, everything else is a pressed button */
const getProps = (item: Item) => {
  const isActive = item.value === value.value;
  if (item.to) return { to: item.to, 'aria-current': isActive ? ('true' as const) : undefined };

  return { type: 'button', 'aria-pressed': isActive, onClick: () => (value.value = item.value) };
};
</script>
<template>
  <!-- Looks like AppTabs, which are for pages of their own -->
  <div class="flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-default bg-elevated p-1" role="group" :aria-label="label">
    <component
      :is="item.to ? NuxtLink : 'button'"
      v-for="item in items"
      :key="item.value"
      v-bind="getProps(item)"
      class="flex flex-auto items-center justify-center gap-2 rounded-md font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-primary"
      :class="[isSmall ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm', item.value === value ? 'bg-accented text-highlighted shadow-sm shadow-black/20' : 'text-muted hover:text-highlighted']"
    >
      <UIcon v-if="item.icon" :name="item.icon" class="size-4 shrink-0" :class="{ 'text-primary': item.value === value }" />
      {{ item.label }}
    </component>
  </div>
</template>
