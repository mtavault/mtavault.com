<script lang="ts" setup>
import { uploadLink } from '~/utils/links';
</script>
<template>
  <UEmpty
    icon="fas:cloud-arrow-up"
    title="No uploads yet"
    description="Share your first map, model or resource. If your older ones are already on the site, request the author name they were released under."
  >
    <template #actions>
      <UButton v-bind="uploadLink" variant="solid" />
      <UButton to="/studio/authors" icon="fas:user-pen" label="Request author name" color="neutral" />
    </template>
  </UEmpty>
</template>
