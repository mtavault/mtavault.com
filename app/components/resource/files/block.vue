<script lang="ts" setup>
import { colorBlock, type CodeBlock } from '~/utils/code';

const props = defineProps<{ block: CodeBlock }>();

const element = useTemplateRef('element');
const isVisible = useElementVisibility(element, { rootMargin: '600px', once: true });

// Plain text until it is needed, so the search of the browser finds everything
const parts = computed(() => (isVisible.value ? colorBlock(props.block) : [{ text: props.block.text }]));
const numbers = computed(() => Array.from({ length: props.block.lines }, (_, index) => props.block.firstLine + index).join('\n'));

const colors = {
  comment: 'text-dimmed italic',
  string: 'text-emerald-300',
  number: 'text-amber-300',
  keyword: 'text-fuchsia-300',
  name: 'text-brand-300',
};
</script>
<template>
  <div ref="element" class="flex w-max min-w-full">
    <pre class="sticky left-0 z-10 min-w-14 shrink-0 bg-(--surface-solid) pr-4 pl-3 text-right text-dimmed select-none" aria-hidden="true">{{ numbers }}</pre>
    <pre class="flex-1 pr-4 [tab-size:4]"><code><span v-for="(part, index) in parts" :key="index" :class="part.type && colors[part.type]">{{ part.text }}</span></code></pre>
  </div>
</template>
