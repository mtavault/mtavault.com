<script lang="ts" setup>
/** `name` is the upload the note is about */
defineProps<{ name: string }>();

const note = defineModel<string>({ required: true });
</script>
<template>
  <!-- Enter would save the form around it -->
  <UInput v-model="note" maxlength="200" placeholder="Why did you pick it? (optional)" :aria-label="`Note for ${name}`" class="w-full" @keydown.enter.prevent />
</template>
