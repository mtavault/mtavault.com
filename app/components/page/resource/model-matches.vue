<script lang="ts" setup>
import { typeIcons } from '~/utils/resource';

type Match = { id: string; sfu: string; name: string; thumbnail?: string | null; authors: any[] };

const COLLAPSED_COUNT = 5;

const props = defineProps<{ resource: any }>();

const { $api } = useNuxtApp();

// Loads in the browser, so the page doesn't have to wait for it. Most resources have no matches, so there is no placeholder that would disappear again.
const { data: matches } = useLazyAsyncData(`model-matches-${props.resource.id}`, () => $api<{ total: number; data: Match[] }>(`/resource/${props.resource.id}/model-matches`), {
  server: false,
});

// Models list the maps that use them, and maps the uploaded models they use
const matchingType = props.resource.type === 'model' ? 'map' : 'model';
const title = matchingType === 'map' ? 'Used in Maps' : 'Custom Models';

const description = computed(() => {
  const total = matches.value?.total ?? 0;
  const count = `${total.toLocaleString('en-US')} ${total === 1 ? matchingType : `${matchingType}s`}`;

  return matchingType === 'map' ? count : `${count}`;
});

const isExpanded = ref(false);
const shownMatches = computed(() => matches.value?.data.slice(0, isExpanded.value ? undefined : COLLAPSED_COUNT) ?? []);
</script>
<template>
  <UPageCard v-if="matches?.total" :ui="{ container: 'gap-y-3' }">
    <PageResourceListCardHeader :icon="typeIcons[matchingType]" :title="title" :description="description" />

    <!-- The key updates the fade, which is only set up once -->
    <UScrollArea id="model-matches" :key="String(isExpanded)" class="-mx-2 lg:max-h-104" shadow>
      <ul class="flex flex-col gap-1">
        <li v-for="match in shownMatches" :key="match.id">
          <ResourceCardCompact :res="{ ...match, type: matchingType }" class="transition-colors hover:bg-elevated has-focus-visible:bg-elevated" />
        </li>
      </ul>
    </UScrollArea>

    <UButton
      v-if="matches.data.length > COLLAPSED_COUNT"
      :label="isExpanded ? 'Show less' : 'Show more'"
      :trailing-icon="isExpanded ? 'fas:chevron-up' : 'fas:chevron-down'"
      :aria-expanded="isExpanded"
      aria-controls="model-matches"
      color="neutral"
      size="sm"
      block
      class="justify-center"
      :ui="{ trailingIcon: 'ms-0 size-3' }"
      @click="isExpanded = !isExpanded"
    />
  </UPageCard>
</template>
