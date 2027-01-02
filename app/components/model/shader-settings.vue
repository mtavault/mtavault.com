<script lang="ts" setup>
import { COLOR_STYLES, type ColorStyleName } from '~/utils/map/color-styles';

withDefaults(
  defineProps<{
    hasReflectiveRoads?: boolean;
    hasDepthOfField?: boolean;
    /** In fullscreen, only what is inside of the view is visible */
    portal?: boolean | HTMLElement;
  }>(),
  { hasReflectiveRoads: true, hasDepthOfField: true, portal: true },
);

const colorStyle = defineModel<ColorStyleName>('colorStyle', { required: true });
const vignette = defineModel<boolean>('vignette', { required: true });
const reflectiveRoads = defineModel<boolean>('reflectiveRoads', { required: true });
const depthOfField = defineModel<boolean>('depthOfField', { required: true });

const styleItems = Object.entries(COLOR_STYLES).map(([value, { label }]) => ({ value: value as ColorStyleName, label }));

const SWITCH_UI = { root: 'flex-row-reverse items-center justify-between gap-6', wrapper: 'ms-0' };
</script>
<template>
  <p class="text-xs font-semibold text-muted">Shaders</p>
  <div class="flex items-center justify-between gap-6 text-sm">
    <span class="font-medium text-default">Colors</span>
    <USelect v-model="colorStyle" :items="styleItems" :portal="portal" size="sm" aria-label="Colors" class="w-36" />
  </div>
  <USwitch v-model="vignette" label="Dark corners" :ui="SWITCH_UI" />
  <USwitch v-if="hasReflectiveRoads" v-model="reflectiveRoads" label="Reflective ground" :ui="SWITCH_UI" />
  <USwitch v-if="hasDepthOfField" v-model="depthOfField" label="Depth of field" :ui="SWITCH_UI" />
</template>
