<script lang="ts" setup>
import { useModelNames } from '~/composables/useModelNames';

type ModelMeta = {
  models: number;
  triangles?: number | null;
  vertices?: number | null;
  textures?: number | null;
  largestTexture?: { width: number; height: number } | null;
};

const props = defineProps<{ resource: any }>();

const meta = computed<ModelMeta | undefined>(() => props.resource.meta);
/** The files of a model can replace different ones */
const modelIds = computed<number[]>(() => [...new Set<number>((props.resource.variants ?? []).map((variant: { objectId: number }) => variant.objectId))]);
const getModelName = useModelNames(`info-${props.resource.id}`, modelIds);
</script>
<template>
  <PageResourceDataRow v-if="modelIds.length" icon="fas:cube" :label="modelIds.length > 1 ? 'Replaces' : 'Model'">
    <ul class="max-h-60 overflow-y-auto">
      <li v-for="id in modelIds" :key="id">
        <ULink raw :to="{ path: '/search', query: { variant: 'model', model: String(id) } }" title="Show all uploads for this model" class="underline-offset-4 hover:underline">
          {{ getModelName(id) ?? 'Model' }}
        </ULink>
        <span class="ml-1.5 text-xs font-normal whitespace-nowrap text-muted">id {{ id }}</span>
      </li>
    </ul>
  </PageResourceDataRow>

  <!-- Protected files can't be read, so everything below may be missing -->
  <template v-if="meta">
    <PageResourceDataRow v-if="meta.models > 1" icon="fas:cubes" label="Models">
      <span class="tabular-nums">{{ meta.models.toLocaleString('en-US') }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow v-if="meta.triangles" icon="fas:draw-polygon" label="Triangles">
      <span class="tabular-nums">{{ meta.triangles.toLocaleString('en-US') }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow v-if="meta.vertices" icon="fas:circle-nodes" label="Vertices">
      <span class="tabular-nums">{{ meta.vertices.toLocaleString('en-US') }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow v-if="meta.textures" icon="fas:image" label="Textures">
      <span class="tabular-nums">{{ meta.textures.toLocaleString('en-US') }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow v-if="meta.largestTexture" icon="fas:expand" label="Largest texture">
      <span class="tabular-nums">{{ meta.largestTexture.width }} × {{ meta.largestTexture.height }}</span>
    </PageResourceDataRow>
  </template>
</template>
