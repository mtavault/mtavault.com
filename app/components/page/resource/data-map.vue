<script lang="ts" setup>
import { difficultyColors } from '~/utils/resource';

const props = defineProps<{ resource: any }>();

const difficultyColor = computed(() => difficultyColors[props.resource.difficulty as keyof typeof difficultyColors]);

const vehicleIds = computed<number[]>(() => props.resource.meta?.vehicles ?? []);
const getModelName = useModelNames(`info-${props.resource.id}`, vehicleIds);
// Uploaded files can contain ids that don't exist in the game
const vehicles = computed(() => vehicleIds.value.map((id) => getModelName(id) ?? `id ${id}`));

const searchLink = (query: Record<string, string>) => ({ path: '/search', query: { variant: 'map', ...query } });
</script>
<template>
  <PageResourceDataRow icon="fas:gamepad-modern" label="Gamemode">
    <ULink raw :to="searchLink({ gamemode: resource.gamemode })" title="Show all maps of this gamemode" class="underline-offset-4 hover:underline">
      {{ gamemode[resource.gamemode as keyof typeof gamemode] ?? resource.gamemode }}
    </ULink>
  </PageResourceDataRow>

  <PageResourceDataRow icon="fas:dial" label="Difficulty">
    <ULink
      raw
      :to="searchLink({ difficulty: resource.difficulty })"
      title="Show all maps of this difficulty"
      class="inline-flex items-center gap-2 underline-offset-4 hover:underline"
      :class="difficultyColor?.text"
    >
      <span class="size-2 shrink-0 rounded-full" :class="difficultyColor?.dot" />
      {{ difficulty[resource.difficulty as keyof typeof difficulty] ?? resource.difficulty }}
    </ULink>
  </PageResourceDataRow>

  <PageResourceDataRow v-if="resource.meta?.total_objects" icon="fas:cubes" label="Objects">
    <span class="tabular-nums">{{ resource.meta.total_objects.toLocaleString('en-US') }}</span>
  </PageResourceDataRow>

  <PageResourceDataRow v-if="resource.meta?.time" icon="fas:clock" label="Time">
    <span class="tabular-nums">{{ resource.meta.time }}</span>
  </PageResourceDataRow>

  <PageResourceDataRow v-if="resource.meta?.weather != null" icon="fas:cloud" label="Weather">
    {{ gtasaWeathers(resource.meta.weather) }}
    <span class="text-xs font-normal whitespace-nowrap text-muted">id {{ resource.meta.weather }}</span>
  </PageResourceDataRow>

  <PageResourceDataRow v-if="vehicles.length" icon="fas:cars" label="Vehicles">
    <PageResourceDataList :items="vehicles" name="vehicles" />
  </PageResourceDataRow>
</template>
