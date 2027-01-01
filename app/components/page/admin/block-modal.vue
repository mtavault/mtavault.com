<script lang="ts" setup>
import type { UnusualVisitor } from '~/composables/useUnusualVisitors';

const props = defineProps<{
  visitor: Pick<UnusualVisitor, 'user' | 'program' | 'canBlockProgram'>;
  loading?: boolean;
}>();
const emit = defineEmits<{ confirm: [isProgramBlocked: boolean] }>();

const isOpen = defineModel<boolean>('open', { default: false });
const isProgramIncluded = ref(false);

const name = computed(() => props.visitor.user?.name || props.visitor.program || 'This visitor');

watch(
  isOpen,
  () => {
    isProgramIncluded.value = props.visitor.canBlockProgram;
  },
  { immediate: true },
);
</script>
<template>
  <AppConfirmModal
    v-model:open="isOpen"
    title="Block this visitor?"
    :description="`${name} will no longer be able to download, upload, comment, like or vote. Browsing the website remains possible.`"
    confirm-label="Block"
    :loading="loading"
    @confirm="emit('confirm', isProgramIncluded)"
  >
    <UCheckbox
      v-if="visitor.canBlockProgram"
      v-model="isProgramIncluded"
      label="Also block the program name"
      :description="`Applies to every visitor using “${visitor.program}”, even from a different address.`"
    />
    <p v-else class="text-sm text-muted">The block applies to {{ visitor.user ? 'the account and the address' : 'the address' }}. Other visitors use the same program, so it cannot be blocked.</p>
  </AppConfirmModal>
</template>
