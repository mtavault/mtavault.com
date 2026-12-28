<script lang="ts" setup>
import { placeColors, placeLabels, type AwardLook } from '~/utils/award';

/** Looks like the badge of an author. Only the icon, the name slides out over whatever is next to it. Has to be inside of a "group/award". */
const props = defineProps<{
  award: AwardLook;
  place?: number;
  /** Softer, for everything that isn't a win */
  subtle?: boolean;
  /** To the left, for badges at the right edge */
  reverse?: boolean;
}>();

const runnerUpColor = computed(() => props.place && placeColors[props.place]);
const isSubtle = computed(() => props.subtle || !!runnerUpColor.value);
</script>
<template>
  <!-- The name ignores the mouse, so the icons below it can still be reached.
       Sizes in whole pixels with an even space around the icon, rem values get rounded and move it off center. -->
  <span class="relative block size-[30px]">
    <span
      class="pointer-events-none absolute top-0 flex h-[30px] w-max items-center rounded-full bg-[color-mix(in_oklab,var(--award-color)_var(--award-tint),var(--ui-bg))] text-sm font-medium whitespace-nowrap transition-shadow group-hover/award:z-10 group-hover/award:shadow-lg group-focus-visible/award:z-10"
      :class="[reverse ? 'right-0 flex-row-reverse' : 'left-0', isSubtle ? 'text-toned [--award-tint:20%]' : 'text-highlighted [--award-tint:34%]']"
      :style="{ '--award-color': runnerUpColor || award.color || 'var(--ui-primary)' }"
    >
      <span class="m-[3px] flex size-[24px] shrink-0 items-center justify-center rounded-full bg-(--award-color)/20">
        <UIcon :name="award.icon ?? 'fas:award'" class="size-[12px] text-(--award-color)" />
      </span>
      <span
        class="grid grid-cols-[0fr] transition-[grid-template-columns] duration-200 ease-out group-hover/award:grid-cols-[1fr] group-focus-visible/award:grid-cols-[1fr] motion-reduce:transition-none"
      >
        <span class="flex min-w-0 gap-1.5 overflow-hidden">
          <!-- Space at both ends, as padding it would stay visible. The gap is enough next to the icon. -->
          <span class="shrink-0" :class="{ 'w-2': reverse }" />
          <span v-if="place && runnerUpColor" class="font-semibold text-(--award-color)">{{ placeLabels[place] }}</span>
          <span>{{ award.name }}</span>
          <slot />
          <span class="shrink-0" :class="{ 'w-2': !reverse }" />
        </span>
      </span>
    </span>
  </span>
</template>
