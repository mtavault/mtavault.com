<script lang="ts" setup>
const props = defineProps<{ text: string }>();

// Every second part was between backticks
const parts = computed(() => props.text.split('`').map((text, index) => ({ text, isCode: index % 2 === 1 })));
</script>
<template>
  <span class="whitespace-pre-line">
    <template v-for="({ text: part, isCode }, index) in parts" :key="index">
      <code v-if="isCode" class="rounded bg-accented px-1.5 py-0.5 text-[0.9em] text-highlighted">{{ part }}</code>
      <template v-else>{{ part }}</template>
    </template>
  </span>
</template>
