<script lang="ts" setup>
import type { PickedObject } from '~/utils/map/types';

const props = defineProps<{ picked: PickedObject }>();

const { copy, copied, text } = useClipboard({ legacy: true });
const isCopied = (value: string) => copied.value && text.value === value;
</script>
<template>
  <!-- The wheel would move the camera -->
  <div class="min-h-0 overflow-y-auto overscroll-contain border-b border-white/10 px-3 py-2" role="region" aria-label="Properties" tabindex="0" @wheel.stop>
    <dl class="grid grid-cols-[auto_1fr] gap-x-4">
      <template v-for="{ label, value, canCopy } in props.picked.properties" :key="label">
        <dt class="py-1 whitespace-nowrap text-white/70">{{ label }}</dt>
        <dd class="flex min-w-0 items-center justify-between gap-2 tabular-nums">
          <span class="py-1 break-words whitespace-pre-line">{{ value }}</span>
          <UButton
            v-if="canCopy"
            :icon="isCopied(value) ? 'fas:check' : 'fas:copy'"
            :aria-label="isCopied(value) ? 'Copied' : `Copy the ${label.toLowerCase()}`"
            color="neutral"
            variant="ghost"
            size="xs"
            @click="copy(value)"
          />
        </dd>
      </template>
    </dl>
    <UButton
      v-if="props.picked.mapLine"
      :icon="isCopied(props.picked.mapLine) ? 'fas:check' : 'fas:code'"
      :label="isCopied(props.picked.mapLine) ? 'Copied' : 'Copy for a .map file'"
      color="neutral"
      variant="soft"
      size="xs"
      class="mt-1.5"
      @click="copy(props.picked.mapLine)"
    />
  </div>
</template>
