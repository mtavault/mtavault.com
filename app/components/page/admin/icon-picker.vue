<script lang="ts" setup>
const props = defineProps<{ icons: string[] }>();

/** Null is no icon */
const selected = defineModel<string | null>({ required: true });

const labelId = useId();

// The saved icon can be one that isn't part of the list, it stays there after choosing another one
const saved = selected.value;
const options = computed(() => (saved && !props.icons.includes(saved) ? [saved, ...props.icons] : props.icons));
</script>
<template>
  <div class="flex flex-col gap-1.5" role="group" :aria-labelledby="labelId">
    <span :id="labelId" class="text-sm font-medium">Icon</span>
    <div class="flex flex-wrap gap-1">
      <UButton icon="fas:ban" title="No icon" aria-label="No icon" color="neutral" :variant="selected ? 'ghost' : 'soft'" :aria-pressed="!selected" @click="selected = null" />
      <UButton
        v-for="icon in options"
        :key="icon"
        :icon="icon"
        :aria-label="icon.slice(4).replaceAll('-', ' ')"
        :color="selected === icon ? 'primary' : 'neutral'"
        :variant="selected === icon ? 'soft' : 'ghost'"
        :aria-pressed="selected === icon"
        @click="selected = icon"
      />
    </div>
  </div>
</template>
