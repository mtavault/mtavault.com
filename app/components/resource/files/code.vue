<script lang="ts" setup>
import { getCodeBlocks } from '~/utils/code';

const props = defineProps<{
  code: string;
  path: string;
  /** Marked and scrolled to */
  line?: number;
}>();

const container = useTemplateRef('container');
const marker = useTemplateRef('marker');
const blocks = computed(() => getCodeBlocks(props.code, props.path));

const scrollToLine = () => {
  if (!container.value) return;

  const top = marker.value ? marker.value.offsetTop - container.value.clientHeight / 3 : 0;
  container.value.scrollTo({ top, left: 0 });

  // The link can be far above the code
  if (marker.value) container.value.scrollIntoView({ block: 'nearest' });
};

onMounted(scrollToLine);
watch(() => [props.code, props.line], scrollToLine, { flush: 'post' });
</script>
<template>
  <!-- Can be focused, so it scrolls with the keyboard as well -->
  <div
    ref="container"
    tabindex="0"
    role="region"
    :aria-label="path"
    class="relative overflow-auto font-mono text-xs leading-5 text-toned [scrollbar-width:thin] [scrollbar-color:var(--ui-border-accented)_transparent] focus-visible:outline-2 -outline-offset-2 outline-primary"
  >
    <div class="relative w-max min-w-full">
      <ResourceFilesBlock v-for="block in blocks" :key="`${path}-${block.firstLine}`" :block="block" />
      <!-- As high as the lines, see leading-5 -->
      <div v-if="line" ref="marker" class="pointer-events-none absolute inset-x-0 z-20 h-5 border-l-2 border-warning bg-warning/15" :style="{ top: `calc(var(--spacing) * ${(line - 1) * 5})` }" />
    </div>
  </div>
</template>
