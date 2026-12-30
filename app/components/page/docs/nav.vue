<script lang="ts" setup>
export type DocsNavGroup = { label: string; items: { id: string; label: string }[] };

const props = defineProps<{ groups: DocsNavGroup[]; active?: string }>();

const nav = useTemplateRef<HTMLElement>('nav');

/** Keeps the active link in view. Only moves the menu, scrollIntoView could stop the page while it scrolls. */
const followActive = () => {
  const link = nav.value?.querySelector<HTMLElement>('[aria-current]');
  const container = nav.value?.parentElement;
  if (!link || !container) return;

  const { top, height } = container.getBoundingClientRect();
  const offset = link.getBoundingClientRect().top - top;
  if (offset < height * 0.1 || offset > height * 0.85) container.scrollBy({ top: offset - height / 2, behavior: 'smooth' });
};

watch(() => props.active, followActive, { flush: 'post' });
</script>
<template>
  <nav ref="nav" class="flex flex-col gap-6" aria-label="Documentation">
    <div v-for="{ label, items } in groups" :key="label" class="flex flex-col gap-1.5">
      <p class="px-3 text-xs font-semibold text-highlighted">{{ label }}</p>
      <ul>
        <li v-for="item in items" :key="item.id">
          <a
            :href="`#${item.id}`"
            :aria-current="item.id === active ? 'location' : undefined"
            class="block rounded-md px-3 py-1.5 text-sm text-muted transition-colors hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary aria-[current=location]:bg-accented aria-[current=location]:font-medium aria-[current=location]:text-highlighted"
          >
            {{ item.label }}
          </a>
        </li>
      </ul>
    </div>
  </nav>
</template>
