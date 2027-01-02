<script lang="ts" setup>
import type { ColorStyleName } from '~/utils/map/color-styles';

defineProps<{
  hasLamps: boolean;
  hasScriptMarkers: boolean;
  /** In fullscreen, only what is inside of the view is visible */
  portal?: boolean | HTMLElement;
}>();

/** From 0 (off) to twice the usual strength */
const MAX_GLOW = 2;

const lights = defineModel<boolean>('lights', { required: true });
const scriptMarkers = defineModel<boolean>('scriptMarkers', { required: true });
const glow = defineModel<number>('glow', { required: true });
const fog = defineModel<boolean>('fog', { required: true });
const brighter = defineModel<boolean>('brighter', { required: true });

const colorStyle = defineModel<ColorStyleName>('colorStyle', { required: true });
const vignette = defineModel<boolean>('vignette', { required: true });
const reflectiveRoads = defineModel<boolean>('reflectiveRoads', { required: true });
const depthOfField = defineModel<boolean>('depthOfField', { required: true });

const SWITCH_UI = { root: 'flex-row-reverse items-center justify-between gap-6', wrapper: 'ms-0' };
</script>
<template>
  <UPopover :portal="portal" :content="{ side: 'top', align: 'end' }" :ui="{ content: 'z-502 flex min-w-48 flex-col gap-3 p-4' }">
    <ModelViewerButton icon="fas:sliders" label="Display" :portal="portal" />
    <template #content>
      <USwitch v-if="hasLamps" v-model="lights" label="Lights" :ui="SWITCH_UI" />
      <div class="flex items-center justify-between gap-6 text-sm">
        <span class="font-medium text-default">Glow</span>
        <!-- Everything would glow in the brighter view -->
        <USlider v-model="glow" :max="MAX_GLOW" :step="0.1" :disabled="brighter" size="sm" aria-label="Glow" class="w-24" />
      </div>
      <USwitch v-model="fog" label="Fog" :ui="SWITCH_UI" />
      <USwitch v-model="brighter" label="Brighter" :ui="SWITCH_UI" />
      <USwitch v-if="hasScriptMarkers" v-model="scriptMarkers" label="Script markers" :ui="SWITCH_UI" />

      <USeparator />
      <ModelShaderSettings v-model:color-style="colorStyle" v-model:vignette="vignette" v-model:depth-of-field="depthOfField" :portal="portal">
        <USwitch v-model="reflectiveRoads" label="Reflective ground" :ui="SWITCH_UI" />
      </ModelShaderSettings>
    </template>
  </UPopover>
</template>
