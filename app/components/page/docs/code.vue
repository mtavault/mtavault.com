<script lang="ts" setup>
import { getCodeTokens } from '~/utils/api-docs';

const props = defineProps<{ code: string; title?: string }>();

const { copy, copied } = useClipboard({ legacy: true });

const tokens = computed(() => getCodeTokens(props.code));

const colors = {
  comment: 'text-muted',
  key: 'text-brand-300',
  string: 'text-emerald-300',
  number: 'text-amber-300',
  keyword: 'text-fuchsia-300',
};
</script>
<template>
  <div class="overflow-hidden rounded-lg border border-default bg-muted/70">
    <div class="flex min-h-10 items-center justify-between gap-2 border-b border-default bg-elevated py-1 pr-1.5 pl-3">
      <slot name="title">
        <span class="text-xs font-medium text-muted">{{ title }}</span>
      </slot>

      <UButton
        :icon="copied ? 'fas:check' : 'fas:copy'"
        :aria-label="copied ? 'Copied' : 'Copy'"
        :title="copied ? 'Copied' : 'Copy'"
        color="neutral"
        variant="ghost"
        size="sm"
        :ui="{ leadingIcon: 'size-3.5' }"
        @click="copy(code)"
      />
    </div>

    <!-- Can be focused, so it scrolls with the keyboard as well -->
    <pre
      class="max-h-96 overflow-auto p-3 text-xs/5 text-toned [scrollbar-width:thin] [scrollbar-color:var(--ui-border-accented)_transparent] focus-visible:outline-2 -outline-offset-2 outline-primary"
      tabindex="0"
    ><code><span v-for="(token, index) in tokens" :key="index" :class="token.type && colors[token.type]">{{ token.text }}</span></code></pre>
  </div>
</template>
