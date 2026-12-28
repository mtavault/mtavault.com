<script lang="ts" setup>
import { difficultyColors, difficultyLabels } from '~/utils/resource';

const props = defineProps<{
  difficulty?: string | null;
  /** For small thumbnails */
  small?: boolean;
  /** Only the text, for places that aren't on top of an image */
  plain?: boolean;
}>();

const color = computed(() => difficultyColors[props.difficulty as keyof typeof difficultyColors]);
const label = computed(() => difficultyLabels[props.difficulty as keyof typeof difficultyLabels]);

const style = computed(() => {
  if (props.plain) return 'gap-1.5 font-medium';

  if (props.small) return 'gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[0.65rem] leading-tight font-medium';

  return 'gap-1.5 rounded-md bg-black/65 px-2 py-1 text-xs font-medium';
});
</script>
<template>
  <span v-if="color" class="inline-flex items-center" :class="[style, color.text]">
    <span class="size-1.5 shrink-0 rounded-full" :class="color.dot" />
    {{ label }}
  </span>
</template>
