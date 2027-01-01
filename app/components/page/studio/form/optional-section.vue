<script lang="ts" setup>
defineProps<{ title: string; /** What is set, so nobody has to open it to find out */ summary: string }>();

const isOpen = defineModel<boolean>('open', { default: false });

// Stays afterwards, images can still be uploading when it is closed again
const wasOpened = ref(isOpen.value);

watch(isOpen, (open) => {
  if (open) wasOpened.value = true;
});
</script>
<template>
  <UCollapsible v-model:open="isOpen" :unmount-on-hide="false" class="border-t border-default first:border-t-0">
    <button type="button" class="group flex w-full items-center gap-4 rounded-md py-3 text-left outline-primary focus-visible:outline-2">
      <span class="min-w-0 flex-1">
        <span class="block font-medium text-highlighted">{{ title }}</span>
        <span class="block truncate text-sm text-muted">{{ summary }}</span>
      </span>
      <UIcon name="fas:chevron-down" class="size-3.5 shrink-0 text-muted transition group-hover:text-highlighted group-data-[state=open]:rotate-180" />
    </button>

    <template #content>
      <div v-if="wasOpened" class="flex flex-col gap-6 px-1 pt-2 pb-6"><slot /></div>
    </template>
  </UCollapsible>
</template>
