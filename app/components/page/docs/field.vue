<script lang="ts" setup>
import { getTypeLabel, type ApiSchema } from '~/utils/api-docs';

const props = defineProps<{
  name: string;
  schema: ApiSchema;
  description?: string;
  /** Next to the type, like "required" */
  note?: string;
}>();

const text = computed(() => props.description ?? props.schema.description);
const values = computed(() => props.schema.enum ?? props.schema.items?.enum);
</script>
<template>
  <li class="flex flex-col gap-1.5 py-3">
    <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <code class="text-sm font-semibold text-highlighted">{{ name }}</code>
      <span class="text-xs text-muted">{{ getTypeLabel(schema) }}</span>
      <span v-if="note" class="text-xs font-medium" :class="note === 'required' ? 'text-primary' : 'text-muted'">{{ note }}</span>
    </div>

    <PageDocsText v-if="text" :text="text" class="text-sm text-toned" />

    <ul v-if="values" class="flex flex-wrap gap-1.5" aria-label="Possible values">
      <li v-for="value in values" :key="value">
        <code class="rounded bg-accented px-1.5 py-0.5 text-xs text-toned">{{ value }}</code>
      </li>
    </ul>

    <slot />
  </li>
</template>
