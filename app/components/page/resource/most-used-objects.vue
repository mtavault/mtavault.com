<script lang="ts" setup>
import { useModelNames } from '~/composables/useModelNames';
import { useResource } from '~/composables/useResource';

type UsedObject = { id: number; amount: number };

const COLLAPSED_COUNT = 5;
const MAX_COUNT = 20;

const route = useRoute();
const { data } = await useResource(computed(() => route.params.id as string));

// Sorted by amount, so the first one is the most used
const objects = computed<UsedObject[]>(() => (data.value.type === 'map' && data.value.meta?.objects) || []);

const description = computed(() => `${objects.value.length.toLocaleString('en-US')} different ${objects.value.length === 1 ? 'object' : 'objects'}`);

const isExpanded = ref(false);
const shownObjects = computed(() => objects.value.slice(0, isExpanded.value ? MAX_COUNT : COLLAPSED_COUNT));

const getModelName = useModelNames(`objects-${data.value.id}`, () => objects.value.slice(0, MAX_COUNT).map(({ id }) => id));

const getShare = (amount: number) => `${((100 / data.value.meta.total_objects) * amount).toFixed(1)}%`;
</script>
<template>
  <UPageCard v-if="objects.length" :ui="{ container: 'gap-y-3' }">
    <PageResourceListCardHeader icon="fas:cubes" title="Most Used Objects" :description="description" />

    <!-- Only scrolls next to the page content, where a long list would not fit on the screen. The key updates the fade, which is only set up once. -->
    <UScrollArea id="most-used-objects" :key="String(isExpanded)" class="-mx-2 lg:max-h-104" shadow>
      <ul class="flex flex-col gap-1">
        <li v-for="object in shownObjects" :key="object.id">
          <ULink
            raw
            :to="`https://dev.prineside.com/en/gtasa_samp_model_id/model/${object.id}`"
            target="_blank"
            external
            class="group/object flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-elevated focus-visible:bg-elevated"
          >
            <div class="size-10 shrink-0 overflow-hidden rounded-md">
              <NuxtImg :src="`/.objects/${object.id}.webp`" provider="cdn" class="size-full scale-250 object-cover" width="150" height="150" loading="lazy" alt="" />
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex justify-between gap-2 text-sm font-medium text-highlighted">
                <span class="truncate">{{ getModelName(object.id) ?? 'Unknown' }}</span>
                <span class="shrink-0 tabular-nums">×{{ object.amount.toLocaleString('en-US') }}</span>
              </div>

              <div class="flex justify-between gap-2 text-xs text-muted tabular-nums">
                <span class="flex items-center gap-1.5">
                  id {{ object.id }}
                  <UIcon
                    name="fas:arrow-up-right-from-square"
                    class="size-2.5 shrink-0 opacity-0 transition-opacity group-hover/object:opacity-100 group-focus-visible/object:opacity-100 pointer-coarse:opacity-100"
                  />
                </span>
                <span>{{ getShare(object.amount) }}</span>
              </div>

              <!-- Compared to the most used object, a share of all objects would leave nearly every bar empty -->
              <UProgress :max="objects[0]!.amount" :model-value="object.amount" size="xs" class="mt-1" aria-hidden="true" />
            </div>
          </ULink>
        </li>
      </ul>
    </UScrollArea>

    <UButton
      v-if="objects.length > COLLAPSED_COUNT"
      :label="isExpanded ? 'Show less' : 'Show more'"
      :trailing-icon="isExpanded ? 'fas:chevron-up' : 'fas:chevron-down'"
      :aria-expanded="isExpanded"
      aria-controls="most-used-objects"
      color="neutral"
      size="sm"
      block
      class="justify-center"
      :ui="{ trailingIcon: 'ms-0 size-3' }"
      @click="isExpanded = !isExpanded"
    />
  </UPageCard>
</template>
