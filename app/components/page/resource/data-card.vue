<script lang="ts" setup>
const [DefineTemplate, ReuseTemplate] = createReusableTemplate();
const route = useRoute();
const { data, refresh, error } = await useResource(computed(() => route.params.id as string));
</script>
<template>
  <DefineTemplate v-slot="{ icon, label, $slots }">
    <div class="grid grid-cols-7 items-baseline">
      <div class="col-span-1">
        <UAvatar :icon="icon" />
      </div>
      <div class="col-span-2 text-sm font-semibold">
        {{ label }}
      </div>
      <div class="col-span-4 text-sm">
        <component :is="$slots.default" />
      </div>
    </div>
  </DefineTemplate>
  <UPageCard>
    <div class="flex flex-col gap-8">
      <ul class="flex flex-col gap-4">
        <ReuseTemplate icon="fas:gamepad-modern" label="Gamemode" v-if="data.type === 'map'">
          {{ gamemode[data.gamemode] }}
        </ReuseTemplate>
        <ReuseTemplate icon="fas:dial" label="Difficulty" v-if="data.type === 'map'">
          {{ difficulty[data.difficulty] }}
        </ReuseTemplate>
        <ReuseTemplate icon="fas:code" label="Kind" v-if="data.type === 'resource'">
          {{ scriptTypes[data.resourceType] }}
        </ReuseTemplate>
        <ReuseTemplate icon="fas:cube" label="Replaces" v-if="data.type === 'model'">
          {{ getModelName(data.objectId) ?? 'Model' }}
          <p class="text-xs text-muted">id: {{ data.objectId }}</p>
        </ReuseTemplate>
        <ReuseTemplate icon="fas:tags" label="Tags" v-if="data.tags?.length">
          <div class="flex items-center gap-1.5 flex-wrap">
            <ResourceTag v-for="tag in data.tags" :key="tag.tagId" :tag="tag.tagId" />
          </div>
        </ReuseTemplate>
        <ReuseTemplate icon="fas:cubes" label="Objects" v-if="data.type === 'map'">
          {{ Intl.NumberFormat('en-us', { notation: 'compact' }).format(data.meta?.total_objects) }}
        </ReuseTemplate>

        <ReuseTemplate icon="fas:clock" label="Time" v-if="data.type === 'map'">
          {{ data.meta?.time }}
        </ReuseTemplate>

        <ReuseTemplate icon="fas:cloud" label="Weather" v-if="data.type === 'map'">
          {{ gtasaWeathers(data.meta?.weather) }}
          <p class="text-xs text-muted">id: {{ data.meta.weather }}</p>
        </ReuseTemplate>

        <ReuseTemplate icon="fas:cars" label="Vehicles" v-if="data.type === 'map'">
          {{ data.meta?.vehicles.map((x) => gtasaVehicles[x].name).join(', ') }}
        </ReuseTemplate>
      </ul>
    </div>
  </UPageCard>
</template>
