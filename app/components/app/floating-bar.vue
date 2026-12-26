<script lang="ts" setup>
defineProps<{
  open: boolean;
  text: string;
  /** Replaces the text for a moment when someone tries to leave */
  warning: string;
}>();

const isWarning = refAutoReset(false, 1500);

const warn = () => {
  isWarning.value = true;
};

defineExpose({ warn });
</script>
<template>
  <!-- Always there, so it is announced when the bar appears. Its height is reserved, so the last field is never covered and the page doesn't jump. -->
  <div class="pointer-events-none sticky bottom-4 z-10 min-h-17" role="status">
    <Transition appear enter-from-class="opacity-0 motion-safe:translate-y-[calc(100%+1rem)]" leave-to-class="opacity-0 motion-safe:translate-y-[calc(100%+1rem)]">
      <div
        v-if="open"
        class="glass pointer-events-auto flex items-center gap-2 rounded-lg bg-(--surface-solid) py-3 pr-3 pl-4 shadow-xl ring shadow-black/50 transition duration-300 ease-out"
        :class="isWarning ? 'shake ring-2 ring-error' : 'ring-accented'"
      >
        <p class="mr-auto text-sm font-medium transition-colors" :class="{ 'text-error': isWarning }">{{ isWarning ? warning : text }}</p>
        <slot />
      </div>
    </Transition>
  </div>
</template>
<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .shake {
    animation: shake 400ms ease-in-out;
  }
}

@keyframes shake {
  20%,
  60% {
    transform: translateX(-6px);
  }
  40%,
  80% {
    transform: translateX(6px);
  }
}
</style>
