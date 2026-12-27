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
const getModelName = useModelNames(`info-${props.resource.id}`, () => [props.resource.objectId]);
</script>
<template>
  <PageResourceDataRow icon="fas:cube" label="Model">
    <ULink raw :to="{ path: '/search', query: { variant: 'model', model: String(resource.objectId) } }" title="Show all uploads for this model" class="underline-offset-4 hover:underline">
      {{ getModelName(resource.objectId) ?? 'Model' }}
    </ULink>
    <span class="ml-1.5 text-xs font-normal whitespace-nowrap text-muted">id {{ resource.objectId }}</span>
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
