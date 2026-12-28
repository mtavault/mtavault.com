<script lang="ts" setup>
import { isBrightColor } from '~/utils/award';

/** When it won, in the color of the award */
defineProps<{ label: string; color: string | null }>();
</script>
<template>
  <span
    class="inline-flex rounded-md px-2.5 py-1 text-xs font-bold shadow-md shadow-black/40"
    :class="isBrightColor(color) ? 'text-black' : 'text-white'"
    :style="{ backgroundColor: color || 'var(--ui-primary)' }"
  >
    {{ label }}
  </span>
</template>
