<script lang="ts" setup>
import type { ApiSchema, ApiSchemas } from '~/utils/api-docs';

defineProps<{ name: string; schema: ApiSchema; schemas: ApiSchemas }>();

const isOpen = ref(false);
</script>
<template>
  <div>
    <button
      type="button"
      class="flex items-center gap-1.5 rounded text-xs font-medium text-muted transition-colors hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <UIcon name="fas:chevron-right" class="size-2.5 transition-transform" :class="{ 'rotate-90': isOpen }" />
      {{ name === 'fields' ? (isOpen ? 'Hide fields' : 'Show fields') : name }}
    </button>

    <PageDocsFields v-if="isOpen" :schema="schema" :schemas="schemas" class="mt-1 border-l border-default pl-4" />
  </div>
</template>
