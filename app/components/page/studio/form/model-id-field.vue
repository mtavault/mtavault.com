<script lang="ts" setup>
import { getModelName } from '~/utils/game/model-name';

defineProps<{ name: string; label: string; description?: string }>();

const objectId = defineModel<number | null>();

const modelName = computed(() => (objectId.value ? getModelName(objectId.value) : undefined));
</script>
<template>
  <UFormField :label="label" :name="name" :description="description" :help="modelName" required :ui="{ label: 'wrap-anywhere' }">
    <UInputNumber
      v-model="objectId"
      :min="1"
      :max="19999"
      :increment="false"
      :decrement="false"
      :format-options="{ useGrouping: false }"
      placeholder="411"
      size="lg"
      class="w-full"
      :ui="{ base: 'text-left' }"
    />
  </UFormField>
</template>
