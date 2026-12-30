<script lang="ts" setup>
import type { ResourceForm } from '~/utils/resource-form';

const variants = defineModel<NonNullable<ResourceForm['variants']>>({ required: true });

const firstId = computed(() => variants.value[0]?.objectId);
const isSame = computed(() => variants.value.every((variant) => variant.objectId === firstId.value));

const useFirstId = () => {
  for (const variant of variants.value) variant.objectId = firstId.value;
};
</script>
<template>
  <PageStudioFormModelIdField
    v-if="variants.length === 1"
    v-model="variants[0]!.objectId"
    name="variants.0.objectId"
    label="Replaced model"
    description="The id of the vehicle, skin or object it replaces."
  />

  <div v-else class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div class="text-sm">
        <p class="font-medium text-default">Replaced models</p>
        <p class="text-muted">The id of the vehicle, skin or object each file replaces.</p>
      </div>
      <UButton label="Use the first id for all" icon="fas:copy" color="neutral" size="xs" :disabled="!firstId || isSame" @click="useFirstId" />
    </div>

    <div class="-m-1 grid max-h-120 gap-4 overflow-y-auto p-1 sm:grid-cols-2">
      <PageStudioFormModelIdField v-for="(variant, index) in variants" :key="variant.path" v-model="variant.objectId" :name="`variants.${index}.objectId`" :label="variant.path" />
    </div>
  </div>
</template>
