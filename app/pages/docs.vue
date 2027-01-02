<script lang="ts" setup>
import type { DocsNavGroup } from '~/components/page/docs/nav.vue';
import { getApiGroups, type ApiDocument, type ApiEndpoint } from '~/utils/api-docs';

const { $api } = useNuxtApp();
const config = useRuntimeConfig();

const { data: document, error, refresh } = await useAsyncData('api-docs', () => $api<ApiDocument>('/openapi.json'));

const baseUrl = computed(() => document.value?.servers[0]?.url ?? config.public.api);
const groups = computed(() => (document.value ? getApiGroups(document.value) : []));

const nav = computed<DocsNavGroup[]>(() => [
  {
    label: 'Get started',
    items: [
      { id: 'introduction', label: 'Introduction' },
      { id: 'good-to-know', label: 'Usage notes' },
      { id: 'images', label: 'Images' },
    ],
  },
  ...groups.value.map(({ name, endpoints }) => ({ label: name, items: endpoints.map(({ id, summary }) => ({ id, label: summary })) })),
]);

const sectionIds = computed(() => nav.value.flatMap(({ items }) => items.map(({ id }) => id)));
const active = ref('introduction');

// The section in the upper part of the window is the one that is read
const sections = shallowRef<HTMLElement[]>([]);
const updateSections = () => (sections.value = sectionIds.value.flatMap((id) => window.document.getElementById(id) ?? []));
onMounted(updateSections);
watch(sectionIds, updateSections, { flush: 'post' });

useIntersectionObserver(
  sections,
  (entries) => {
    const entry = entries.find(({ isIntersecting }) => isIntersecting);
    if (entry) active.value = entry.target.id;
  },
  { rootMargin: '-20% 0px -75% 0px' },
);

const jumpItems = computed(() => nav.value.map(({ label, items }) => [{ type: 'label' as const, label }, ...items.map((item) => ({ label: item.label, value: item.id }))]));
const jumpTo = (id: string) => {
  window.location.hash = id;
};

const tried = shallowRef<ApiEndpoint>();
const isTryOpen = ref(false);
const tryEndpoint = (endpoint: ApiEndpoint) => {
  tried.value = endpoint;
  isTryOpen.value = true;
};

const description = 'Use mtavault’s maps, models and resources in your own MTA server, bot or tool. It is free of charge, does not require an API key and includes Lua examples.';

useSeoMeta({ title: 'API', ogTitle: 'mtavault API', description, ogDescription: description });
</script>
<template>
  <AppBackdrop />
  <UContainer>
    <div class="grid gap-x-10 py-8 max-lg:pt-0 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside
        class="sticky top-(--ui-header-height) max-h-[calc(100dvh-var(--ui-header-height))] self-start overflow-y-auto py-4 [scrollbar-width:thin] [scrollbar-color:var(--ui-border-accented)_transparent] max-lg:hidden"
      >
        <PageDocsNav :groups="nav" :active="active" />
      </aside>

      <div class="min-w-0 lg:py-4">
        <div class="sticky top-[calc(var(--ui-header-height)+0.75rem)] z-20 mb-8 rounded-lg bg-(--surface-solid) lg:hidden">
          <USelectMenu :model-value="active" :items="jumpItems" value-key="value" icon="fas:list" size="lg" class="w-full" aria-label="Jump to" @update:model-value="jumpTo" />
        </div>

        <PageDocsIntro :base-url="baseUrl" :file-url="`${config.public.api}/openapi.json`" />

        <AppLoadError v-if="error || !document" title="Could not load the endpoints" @retry="refresh()" />
        <template v-else>
          <section v-for="group in groups" :key="group.name" class="pt-6" :aria-label="group.name">
            <PageDiscoverSectionHeader :icon="group.icon" :title="group.name" />
            <p class="mt-2 mb-8 text-toned">{{ group.description }}</p>

            <PageDocsEndpoint v-for="endpoint in group.endpoints" :key="endpoint.id" :endpoint="endpoint" :base-url="baseUrl" :schemas="document.components.schemas" @try="tryEndpoint(endpoint)" />
          </section>
        </template>
      </div>
    </div>

    <PageDocsTryPanel v-if="tried" v-model:open="isTryOpen" :endpoint="tried" :base-url="baseUrl" />
  </UContainer>
</template>
