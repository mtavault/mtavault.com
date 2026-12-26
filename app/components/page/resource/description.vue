<script lang="ts" setup>
const props = defineProps<{
  content: string;
}>();

const { cdn } = useRuntimeConfig().public;
const html = computed(() => renderMarkdown(props.content, cdn));
</script>
<template>
  <UPageCard>
    <div class="rich-text" v-html="html" />
  </UPageCard>
</template>
