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
  <!-- A new tab keeps the vote open -->
  <ResourceCardVertical :res="resource" target="_blank" :is-marked="isPicked">
    <template #footer>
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
    </template>
  </ResourceCardVertical>
</template>
