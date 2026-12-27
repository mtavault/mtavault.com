<script lang="ts" setup>
import { toDay } from '~/utils/resource-form';

const date = defineModel<string>();

const today = toDay(new Date());
</script>
<template>
  <UFormField label="Release date" name="createdAt" required>
    <UInput v-model="date" type="date" :max="today" size="lg" class="w-full" />
  </UFormField>
</template>
