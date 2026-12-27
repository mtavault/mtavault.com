<script lang="ts" setup>
const date = defineModel<string>();

const today = toDay(new Date());
</script>
<template>
  <UFormField label="Release date" name="createdAt" required>
    <UInput v-model="date" type="date" :max="today" size="lg" class="w-full sm:w-56" />
  </UFormField>
</template>
