<script lang="ts" setup>
defineProps<{ isMissing: boolean; /** Nobody has changed what was found in the upload */ isFound: boolean; isImported?: boolean }>();
</script>
<template>
  <span v-if="isMissing" class="font-medium text-warning">Still needed</span>
  <span v-else-if="isFound" class="text-success">{{ isImported ? 'From GitHub' : 'From your file' }}</span>
</template>
