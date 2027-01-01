<script lang="ts" setup>
const structure = [
  { name: 'infernus.dff', icon: 'fas:cube', depth: 0 },
  { name: 'infernus.txd', icon: 'fas:palette', depth: 0 },
  { name: 'variants', icon: 'fas:folder', depth: 0 },
  { name: 'Ducktail Spoiler', icon: 'fas:folder', depth: 1 },
  { name: 'infernus.dff', icon: 'fas:cube', depth: 2 },
  { name: 'Widebody', icon: 'fas:folder', depth: 1 },
  { name: 'infernus.dff', icon: 'fas:cube', depth: 2 },
  { name: 'infernus.txd', icon: 'fas:palette', depth: 2 },
  { name: 'skins', icon: 'fas:folder', depth: 0 },
  { name: 'Camo', icon: 'fas:folder', depth: 1 },
  { name: 'infernus.txd', icon: 'fas:palette', depth: 2 },
  { name: 'Flames', icon: 'fas:folder', depth: 1 },
  { name: 'infernus.txd', icon: 'fas:palette', depth: 2 },
];
</script>
<template>
  <UCollapsible class="rounded-lg bg-elevated ring ring-default">
    <UButton
      label="Does your model have several variants?"
      icon="fas:folder-tree"
      trailing-icon="fas:chevron-down"
      color="neutral"
      variant="ghost"
      block
      class="group p-4"
      :ui="{ trailingIcon: 'ms-auto transition-transform group-data-[state=open]:rotate-180' }"
    />

    <template #content>
      <div class="flex flex-col gap-4 px-4 pt-2 pb-4 text-sm">
        <p>Models can have several variants, and each variant can have its own textures.</p>

        <ul class="flex flex-col gap-2 rounded-md bg-default p-4 font-mono" aria-label="Example of the folders in your .zip">
          <li v-for="({ name, icon, depth }, index) in structure" :key="index" class="flex items-center gap-2 wrap-anywhere" :style="{ paddingInlineStart: `${depth * 1.5}rem` }">
            <UIcon :name="icon" class="shrink-0 text-muted" />
            {{ name }}
          </li>
        </ul>
      </div>
    </template>
  </UCollapsible>
</template>
