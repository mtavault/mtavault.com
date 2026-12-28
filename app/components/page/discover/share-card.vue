<script lang="ts" setup>
import type { VariantType } from '~/utils/resource';
import { uploadLink } from '~/utils/links';

defineProps<{ type: VariantType }>();
</script>
<template>
  <NuxtLink
    :to="uploadLink.to"
    class="flex h-full min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-accented p-4 text-center transition-colors hover:border-primary hover:bg-elevated focus-visible:border-primary"
  >
    <span class="flex size-11 items-center justify-center rounded-full bg-primary/20 text-primary">
      <UIcon :name="uploadLink.icon" class="size-5" />
    </span>
    <span>
      <span class="block font-semibold text-highlighted">Upload your {{ type }}</span>
      <span class="text-sm text-muted">Yours could be here</span>
    </span>
  </NuxtLink>
</template>
