<script lang="ts" setup>
import { getPlaceColor, placeLabels } from '~/utils/award';

defineProps<{ place: number }>();
</script>
<template>
  <span class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs leading-none font-bold text-black" :style="{ backgroundColor: getPlaceColor(place) }">
    <UIcon v-if="place === 1" name="fas:crown" class="size-3" />
    {{ placeLabels[place] }}
  </span>
</template>
