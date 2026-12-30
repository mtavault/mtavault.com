<script lang="ts" setup>
import { getFields, getKinds, type ApiSchema, type ApiSchemas } from '~/utils/api-docs';

const props = defineProps<{ schema: ApiSchema; schemas: ApiSchemas }>();

/** More of them stay closed at first */
const MAX_OPEN = 8;

const fields = computed(() =>
  getFields(props.schema, props.schemas).map((field) => {
    const kinds = getKinds(field.schema);

    return { ...field, inner: kinds.length ? kinds : getFields(field.schema, props.schemas).length ? [{ name: 'fields', schema: field.schema }] : [] };
  }),
);

const isLong = computed(() => fields.value.length > MAX_OPEN);
const isOpen = ref(!isLong.value);
</script>
<template>
  <div class="flex flex-col">
    <UButton
      v-if="isLong"
      :label="isOpen ? 'Hide fields' : `Show ${fields.length} fields`"
      trailing-icon="fas:chevron-down"
      color="neutral"
      size="sm"
      class="group self-start"
      :aria-expanded="isOpen"
      :ui="{ trailingIcon: 'size-3 transition-transform group-aria-expanded:rotate-180' }"
      @click="isOpen = !isOpen"
    />

    <ul v-if="isOpen" class="divide-y divide-default">
      <PageDocsField v-for="{ name, schema: field, isOptional, inner } in fields" :key="name" :name="name" :schema="field" :note="isOptional ? 'optional' : undefined">
        <PageDocsInnerFields v-for="part in inner" :key="part.name" :name="part.name" :schema="part.schema" :schemas="schemas" />
      </PageDocsField>
    </ul>
  </div>
</template>
