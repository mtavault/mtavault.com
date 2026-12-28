<script lang="ts" setup>
import type { useMapMenu } from '~/composables/useMapMenu';
import { browseLink } from '~/utils/links';

defineProps<{ groups: ReturnType<typeof useMapMenu>['value'] }>();

const emit = defineEmits<{ select: [] }>();

const linkClass =
  'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-elevated hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary';
</script>
<template>
  <div class="p-2">
    <div class="grid auto-cols-fr grid-flow-col gap-2">
      <section v-for="group in groups" :key="group.label" :aria-label="group.label">
        <p class="px-2.5 py-1.5 text-xs font-semibold text-muted">{{ group.label }}</p>
        <ul class="flex flex-col gap-0.5">
          <li v-for="{ label, icon, dot, ...link } in group.links" :key="label">
            <ULink v-bind="link" raw :class="linkClass" active-class="bg-elevated text-highlighted" inactive-class="text-toned" @click="emit('select')">
              <UIcon v-if="icon" :name="icon" class="size-4 shrink-0 text-muted" />
              <span v-if="dot" class="mx-1 size-2 shrink-0 rounded-full" :class="dot" />
              <span class="truncate">{{ label }}</span>
            </ULink>
          </li>
        </ul>
      </section>
    </div>

    <div class="mt-2 border-t border-default pt-2">
      <ULink :to="browseLink.to" raw :class="linkClass" class="text-toned" @click="emit('select')">
        <UIcon :name="browseLink.icon" class="size-4 shrink-0 text-muted" />
        Browse all maps, models and resources
      </ULink>
    </div>
  </div>
</template>
