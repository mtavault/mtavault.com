<script lang="ts" setup>
import { gtasaWeathers } from '~/utils/game/weather';
import { useModelNames } from '~/composables/useModelNames';
import { gamemodeLabels } from '~/utils/resource';

const props = defineProps<{ resource: any }>();

const vehicleIds = computed<number[]>(() => props.resource.meta?.vehicles ?? []);
const getModelName = useModelNames(`info-${props.resource.id}`, vehicleIds);
// Uploaded files can contain ids that don't exist in the game
const vehicles = computed(() => vehicleIds.value.map((id) => getModelName(id) ?? `id ${id}`));

const searchLink = (query: Record<string, string>) => ({ path: '/search', query: { variant: 'map', ...query } });
</script>
<template>
  <PageResourceDataRow icon="fas:gamepad-modern" label="Gamemode">
    <ULink raw :to="searchLink({ gamemode: resource.gamemode })" title="Show all maps of this gamemode" class="underline-offset-4 hover:underline">
      {{ gamemodeLabels[resource.gamemode as keyof typeof gamemodeLabels] ?? resource.gamemode }}
    </ULink>
  </PageResourceDataRow>

  <PageResourceDataRow icon="fas:dial" label="Difficulty">
    <ULink raw :to="searchLink({ difficulty: resource.difficulty })" title="Show all maps of this difficulty" class="group/difficulty inline-flex align-top">
      <ResourceDifficultyBadge :difficulty="resource.difficulty" plain class="underline-offset-4 group-hover/difficulty:underline" />
    </ULink>
  </PageResourceDataRow>

  <PageResourceDataRow v-if="resource.song" icon="fas:music" label="Music">
    <span class="block">{{ resource.song.title }}</span>
    <span v-if="resource.song.artist" class="block text-xs font-normal text-muted">{{ resource.song.artist }}</span>
    <span v-if="!resource.song.isConfirmed" title="Detected automatically and not checked yet" class="block text-xs font-normal text-dimmed">Not confirmed</span>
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
