<script lang="ts" setup>
const date = defineModel<string>();

const today = toDay(new Date());
</script>
<template>
  <UFormField label="Release date" name="createdAt" description="Shown on the page and used to sort by newest." required>
    <UInput v-model="date" type="date" :max="today" size="lg" class="w-full sm:w-56" />
  </UFormField>
</template>
