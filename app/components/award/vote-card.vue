<script lang="ts" setup>
import type { AwardWinner } from '~/utils/award';

defineProps<{
  resource: AwardWinner['resource'];
  isPicked: boolean;
  /** Without a vote left, or while another one is saved */
  disabled?: boolean;
  loading?: boolean;
  /** Only the map, for visitors who are not logged in */
  readonly?: boolean;
}>();
const emit = defineEmits<{ toggle: [] }>();
</script>
<template>
  <article
    class="group relative isolate flex h-full flex-col overflow-hidden rounded-lg border bg-(--surface-solid) transition-colors"
    :class="isPicked ? 'border-primary ring-1 ring-primary' : 'border-default hover:border-accented'"
  >
    <div class="relative aspect-video overflow-hidden">
      <ResourceThumbnail :resource="resource" :width="450" loading="lazy" alt="" class="size-full object-cover" />
      <ResourceDifficultyBadge :difficulty="resource.difficulty" class="absolute top-2 left-2 z-10" />
    </div>

    <div class="flex flex-1 items-center gap-3 p-3">
      <div class="min-w-0 flex-1 text-sm">
        <h3 class="truncate text-base! font-medium text-highlighted">
          <!-- The link covers the whole card, a new tab keeps the vote open -->
          <ResourceLink
            :id="resource.sfu"
            :type="resource.type"
            target="_blank"
            :title="resource.name"
            class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
          >
            {{ resource.name }}
          </ResourceLink>
        </h3>
        <p v-if="resource.authors.length" class="truncate text-xs text-muted">by <ResourceAuthorList :authors="resource.authors" plain /></p>
      </div>

      <UButton
        v-if="!readonly"
        :label="isPicked ? 'Voted' : 'Vote'"
        :icon="isPicked ? 'fas:check' : 'fas:plus'"
        :color="isPicked ? 'primary' : 'neutral'"
        :variant="isPicked ? 'solid' : 'soft'"
        :disabled="disabled"
        :loading="loading"
        :aria-pressed="isPicked"
        :aria-label="`Vote for ${resource.name}`"
        class="relative z-20 shrink-0"
        @click="emit('toggle')"
      />
    </div>
  </article>
</template>
