<script lang="ts" setup>
import { typeIcons, typePaths } from '~/utils/resource';

type Match = { id: string; sfu: string; name: string; thumbnail?: string | null; authors: string[] };

const COLLAPSED_COUNT = 5;

const props = defineProps<{ resource: any }>();

const { $api } = useNuxtApp();

const { data: matches } = await useAsyncData(`model-matches-${props.resource.id}`, () => $api<{ total: number; data: Match[] }>(`/resource/${props.resource.id}/model-matches`));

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
          <ULink raw :to="`/${typePaths[matchingType]}/${match.sfu}`" class="flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-elevated focus-visible:bg-elevated">
            <div class="aspect-video h-10 shrink-0 overflow-hidden rounded-md">
              <ResourceThumbnail :resource="match" class="size-full object-cover" width="160" height="90" loading="lazy" alt="" />
            </div>

            <div class="min-w-0 flex-1 text-sm">
              <div class="truncate font-medium text-highlighted">{{ match.name }}</div>
              <div class="truncate text-xs text-muted">by {{ match.authors.join(', ') }}</div>
            </div>
          </ULink>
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
