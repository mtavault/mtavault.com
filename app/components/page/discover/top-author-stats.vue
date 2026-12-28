<script lang="ts" setup>
import type { TopAuthor } from '~/utils/discover';

defineProps<{ author: TopAuthor }>();
</script>
<template>
  <p class="truncate text-sm text-muted tabular-nums">
    {{ author.views.toLocaleString('en-US') }} {{ author.views === 1 ? 'view' : 'views' }} • {{ author.uploads.toLocaleString('en-US') }}
    {{ author.uploads === 1 ? 'upload' : 'uploads' }}
  </p>
</template>
