<script lang="ts" setup>
const structure = [
  { name: 'infernus.dff', icon: 'fas:cube', depth: 0 },
  { name: 'infernus.txd', icon: 'fas:palette', depth: 0 },
  { name: 'Variants', icon: 'fas:folder', depth: 0 },
  { name: 'Spoiler/infernus.dff', icon: 'fas:cube', depth: 1 },
  { name: 'Widebody/infernus.dff', icon: 'fas:cube', depth: 1 },
  { name: 'Skins', icon: 'fas:folder', depth: 0 },
  { name: 'Red/infernus.txd', icon: 'fas:palette', depth: 1 },
  { name: 'Blue/infernus.txd', icon: 'fas:palette', depth: 1 },
];
</script>
<template>
  <UCollapsible class="rounded-lg bg-elevated ring ring-default">
    <UButton
      label="Several variants or skins?"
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
        <p>Put the default files at the top and everything else in a folder each. Visitors can switch between them in the 3D view, by the names of the folders.</p>

        <ul class="flex flex-col gap-2 rounded-md bg-default p-4 font-mono" aria-label="Example of the folders in your .zip">
          <li v-for="{ name, icon, depth } in structure" :key="name" class="flex items-center gap-2 wrap-anywhere" :class="{ 'ps-6': depth }">
            <UIcon :name="icon" class="shrink-0 text-muted" />
            {{ name }}
          </li>
        </ul>

        <p>If a variant needs its own textures, put the .txd next to its .dff.</p>
      </div>
    </template>
  </UCollapsible>
</template>
