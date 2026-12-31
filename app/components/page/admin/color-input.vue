<script lang="ts" setup>
/** Null is the default color */
const color = defineModel<string | null>({ required: true });

/** Undefined while it's incomplete, also takes the short form like "#fff" and values without the # */
const parseColor = (text: string) => {
  const hex = text.trim().replace(/^#/, '').toLowerCase();

  if (!hex) return null;

  if (/^[0-9a-f]{3}$/.test(hex)) return `#${hex.replace(/./g, '$&$&')}`;

  return /^[0-9a-f]{6}$/.test(hex) ? `#${hex}` : undefined;
};

const text = ref(color.value ?? '');

const setColor = (value: string | null) => {
  color.value = value;
  text.value = value ?? '';
};

const readColor = () => {
  const value = parseColor(text.value);
  if (value !== undefined) color.value = value;
};

// A wrong value stays, the form can't be saved until it's fixed
const formatColor = () => {
  const value = parseColor(text.value);
  if (value !== undefined) setColor(value);
};

// Leaves the text alone while someone is typing
watch(color, () => {
  if (parseColor(text.value) !== color.value) text.value = color.value ?? '';
});
</script>
<template>
  <div class="flex items-center gap-2">
    <UPopover :ui="{ content: 'z-502 p-3' }">
      <UButton color="neutral" size="lg" square aria-label="Pick a color">
        <span class="size-5 rounded-full bg-primary" :style="color ? { backgroundColor: color } : undefined" />
      </UButton>
      <template #content>
        <UColorPicker :model-value="color ?? undefined" @update:model-value="setColor($event?.toLowerCase() ?? null)" />
      </template>
    </UPopover>
    <UInput
      v-model="text"
      size="lg"
      placeholder="Default"
      aria-label="Color code"
      pattern="\s*#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\s*"
      title="A color code such as #7185f5"
      spellcheck="false"
      autocomplete="off"
      class="w-32"
      @update:model-value="readColor"
      @change="formatColor"
    />
    <UButton v-if="color" label="Reset" color="neutral" variant="ghost" @click="setColor(null)" />
  </div>
</template>
