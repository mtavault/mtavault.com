<script lang="ts" setup>
import type { OwnAuthor } from '~/composables/useOwnAuthors';

defineProps<{ authors: OwnAuthor[] }>();
</script>
<template>
  <UPageCard icon="fas:user-pen" title="Your Names">
    <p v-if="!authors.length" class="text-sm text-muted">No author name is linked to your account yet.</p>

    <ul v-else class="flex flex-col divide-y divide-default">
      <li v-for="author in authors" :key="author.id" class="flex items-center justify-between gap-3 py-2 text-sm">
        <span class="truncate font-medium text-highlighted">{{ author.name }}</span>
        <span class="text-xs whitespace-nowrap text-muted">{{ author.resourceCount }} public {{ author.resourceCount === 1 ? 'upload' : 'uploads' }}</span>
      </li>
    </ul>
  </UPageCard>
</template>
