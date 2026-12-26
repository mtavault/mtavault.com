<script lang="ts" setup>
import { difficultyColors, scriptTypes } from '~/utils/resource';

const [DefineRow, ReuseRow] = createReusableTemplate<{ icon: string; label: string }>();

const MAX_VEHICLES = 3;

const route = useRoute();
const { data } = await useResource(computed(() => route.params.id as string));

const isMap = computed(() => data.value.type === 'map');
const difficultyColor = computed(() => difficultyColors[data.value.difficulty as keyof typeof difficultyColors]);

const vehicleIds = computed<number[]>(() => data.value.meta?.vehicles ?? []);
const getModelName = useModelNames(`info-${data.value.id}`, () => (data.value.objectId ? [data.value.objectId] : vehicleIds.value));
// Uploaded files can contain ids that don't exist in the game
const vehicles = computed(() => vehicleIds.value.map((id) => getModelName(id) ?? `id ${id}`));

const showAllVehicles = ref(false);
const shownVehicles = computed(() => (showAllVehicles.value ? vehicles.value : vehicles.value.slice(0, MAX_VEHICLES)));
const hiddenVehicles = computed(() => vehicles.value.length - shownVehicles.value.length);

const searchLink = (query: Record<string, string>) => ({ path: '/search', query: { variant: data.value.type, ...query } });
</script>
<template>
  <DefineRow v-slot="{ icon, label, $slots }">
    <div class="flex items-start justify-between gap-4 py-2.5">
      <dt class="flex shrink-0 items-center gap-2.5 text-muted">
        <UIcon :name="icon" class="size-4 shrink-0" />
        {{ label }}
      </dt>
      <dd class="min-w-0 text-right font-medium text-highlighted wrap-break-word">
        <component :is="$slots.default" />
      </dd>
    </div>
  </DefineRow>

  <UPageCard>
    <dl class="-my-2.5 min-w-0 divide-y divide-default text-sm">
      <template v-if="isMap">
        <ReuseRow icon="fas:gamepad-modern" label="Gamemode">
          <ULink raw :to="searchLink({ gamemode: data.gamemode })" title="Show all maps of this gamemode" class="underline-offset-4 hover:underline">
            {{ gamemode[data.gamemode] ?? data.gamemode }}
          </ULink>
        </ReuseRow>

        <ReuseRow icon="fas:dial" label="Difficulty">
          <ULink
            raw
            :to="searchLink({ difficulty: data.difficulty })"
            title="Show all maps of this difficulty"
            class="inline-flex items-center gap-2 underline-offset-4 hover:underline"
            :class="difficultyColor?.text"
          >
            <span class="size-2 shrink-0 rounded-full" :class="difficultyColor?.dot" />
            {{ difficulty[data.difficulty] ?? data.difficulty }}
          </ULink>
        </ReuseRow>

        <ReuseRow v-if="data.meta?.total_objects" icon="fas:cubes" label="Objects">
          <span class="tabular-nums">{{ data.meta.total_objects.toLocaleString('en-US') }}</span>
        </ReuseRow>

        <ReuseRow v-if="data.meta?.time" icon="fas:clock" label="Time">
          <span class="tabular-nums">{{ data.meta.time }}</span>
        </ReuseRow>

        <ReuseRow v-if="data.meta?.weather != null" icon="fas:cloud" label="Weather">
          {{ gtasaWeathers(data.meta.weather) }}
          <span class="text-xs font-normal whitespace-nowrap text-muted">id {{ data.meta.weather }}</span>
        </ReuseRow>

        <ReuseRow v-if="vehicles.length" icon="fas:cars" label="Vehicles">
          {{ shownVehicles.join(', ') }}
          <UButton
            v-if="hiddenVehicles"
            :label="`+${hiddenVehicles}`"
            :aria-label="`Show ${hiddenVehicles} more vehicles`"
            color="neutral"
            size="xs"
            class="ml-0.5 rounded-full px-2 py-0 align-middle"
            @click="showAllVehicles = true"
          />
        </ReuseRow>
      </template>

      <ReuseRow v-else-if="data.type === 'resource'" icon="fas:code" label="Kind">
        {{ scriptTypes[data.resourceType as keyof typeof scriptTypes] }}
      </ReuseRow>

      <ReuseRow v-else icon="fas:cube" label="Replaces">
        <ULink raw :to="searchLink({ model: String(data.objectId) })" title="Show all uploads for this model" class="underline-offset-4 hover:underline">
          {{ getModelName(data.objectId) ?? 'Model' }}
        </ULink>
        <span class="text-xs font-normal whitespace-nowrap text-muted">id {{ data.objectId }}</span>
      </ReuseRow>

      <!-- Tags need the full width -->
      <div v-if="data.tags?.length" class="py-3">
        <dt class="sr-only">Tags</dt>
        <dd class="flex flex-wrap gap-1.5">
          <ResourceTag v-for="tag in data.tags" :key="tag.tagId" :tag="tag.tagId" :is-special="tag.isSpecial" />
        </dd>
      </div>
    </dl>
  </UPageCard>
</template>
