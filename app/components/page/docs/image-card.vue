<script lang="ts" setup>
const props = defineProps<{ title: string; text: string; url: string }>();

const { copy, copied } = useClipboard({ legacy: true });

// Every second part is a placeholder like {id}
const urlParts = computed(() => props.url.split(/({\w+})/));
</script>
<template>
  <li class="flex flex-col overflow-hidden rounded-lg border border-default bg-elevated">
    <div class="relative flex aspect-video items-center justify-center overflow-hidden border-b border-default bg-muted/70">
      <slot />
    </div>

    <div class="flex flex-1 flex-col gap-1.5 p-4">
      <h3 class="text-base! font-semibold text-highlighted">{{ title }}</h3>
      <PageDocsText :text="text" class="text-sm text-toned" />

      <div class="mt-auto pt-2.5">
        <div class="flex items-center gap-1 rounded-md bg-muted/70 py-1 pr-1 pl-3">
          <code class="min-w-0 flex-1 py-1 text-xs/5 wrap-anywhere text-toned">
            <span v-for="(part, index) in urlParts" :key="index" :class="{ 'text-brand-300': index % 2 }">{{ part }}</span>
          </code>
          <UButton
            :icon="copied ? 'fas:check' : 'fas:copy'"
            :aria-label="copied ? 'Copied' : `Copy the URL: ${title}`"
            color="neutral"
            variant="ghost"
            size="sm"
            :ui="{ leadingIcon: 'size-3.5' }"
            @click="copy(url)"
          />
        </div>
      </div>
    </div>
  </li>
</template>
