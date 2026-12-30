<script lang="ts" setup>
import type { Voting } from '~/utils/voting';

const props = defineProps<{
  resource: Voting['candidates'][number];
  isPicked: boolean;
  /** Without a vote left */
  disabled?: boolean;
  loading?: boolean;
  /** The text on the button is dark on a bright award color */
  isBright?: boolean;
}>();
const emit = defineEmits<{ toggle: [] }>();

const label = computed(() => (props.isPicked ? 'Voted' : 'Vote'));
</script>
<template>
  <div
    class="overflow-hidden rounded-lg border bg-(--surface-solid) transition-colors"
    :class="isPicked ? 'border-(--award-color) ring-1 ring-(--award-color)' : 'border-default hover:border-accented'"
  >
    <!-- A new tab keeps the vote open -->
    <ResourceCardVertical :res="resource" target="_blank" is-framed />

    <div class="px-3 pb-3">
      <UButton
        :label="label"
        :icon="isPicked ? 'fas:check' : 'fas:plus'"
        color="neutral"
        block
        :disabled="disabled"
        :loading="loading"
        :aria-pressed="isPicked"
        :aria-label="`Vote for ${resource.name}`"
        class="font-semibold"
        :class="isPicked && ['bg-(--award-color)! hover:brightness-110', isBright ? 'text-black!' : 'text-white!']"
        @click="emit('toggle')"
      />
    </div>
  </div>
</template>
