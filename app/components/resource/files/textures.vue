<script lang="ts" setup>
import type { TextureImage } from '~/utils/model/txd';
import { getExtension } from '~/utils/zip-file';

type NamedTexture = { name: string; image: TextureImage };

const props = defineProps<{ url: string; path: string }>();

const { $api } = useNuxtApp();

const textures = shallowRef<NamedTexture[]>([]);
/** The one that is shown large */
const opened = shallowRef<NamedTexture>();
const status = ref<'loading' | 'ready' | 'error'>('loading');

const load = async (): Promise<NamedTexture[]> => {
  const [{ parseModelFile }, buffer] = await Promise.all([import('~/utils/model/parser'), $api<ArrayBuffer>(props.url, { responseType: 'arrayBuffer' })]);
  if (getExtension(props.path) === 'dds') return [{ name: props.path.split('/').at(-1)!, image: await parseModelFile('dds', buffer) }];

  const images = await parseModelFile('txd', buffer);

  return [...images].map(([name, image]) => ({ name, image })).sort((a, b) => a.name.localeCompare(b.name));
};

onMounted(async () => {
  try {
    textures.value = await load();
    if (textures.value.length === 1) opened.value = textures.value[0];
    status.value = 'ready';
  } catch (err) {
    console.warn('Could not show the textures', err);
    status.value = 'error';
  }
});

const getSize = ({ image }: NamedTexture) => `${image.width} × ${image.height}`;
</script>
<template>
  <p v-if="status === 'loading'" class="flex items-center justify-center gap-2 p-8 text-sm text-muted">
    <UIcon name="fas:spinner-third" class="size-4 shrink-0 animate-spin" />
    Loading the textures…
  </p>

  <UEmpty v-else-if="status === 'error'" icon="fas:eye-slash" title="Could not show this file" description="It is damaged or uses a format that is not supported." />
  <UEmpty v-else-if="!textures.length" icon="fas:image" title="No textures" description="This file contains no textures that can be shown." />

  <div v-else-if="opened" class="flex flex-col">
    <div class="flex items-center gap-3 px-4 pt-3 text-sm">
      <UButton v-if="textures.length > 1" icon="fas:arrow-left" label="All textures" color="neutral" variant="ghost" size="sm" @click="opened = undefined" />
      <span class="min-w-0 truncate text-highlighted">{{ opened.name }}</span>
      <span class="shrink-0 text-xs text-muted tabular-nums">{{ getSize(opened) }}</span>
    </div>
    <div class="flex min-h-0 flex-1 items-center justify-center p-4">
      <ResourceFilesTexture :image="opened.image" :name="opened.name" />
    </div>
  </div>

  <div v-else class="overflow-y-auto p-4 [scrollbar-width:thin] [scrollbar-color:var(--ui-border-accented)_transparent]">
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
      <li v-for="texture in textures" :key="texture.name" class="min-w-0">
        <button
          type="button"
          class="flex w-full cursor-pointer flex-col gap-2 rounded-lg border border-default bg-elevated p-2 text-left transition-colors hover:border-accented focus-visible:outline-2 focus-visible:outline-primary"
          @click="opened = texture"
        >
          <span class="flex aspect-square w-full items-center justify-center overflow-hidden">
            <ResourceFilesTexture :image="texture.image" :name="texture.name" />
          </span>
          <span class="w-full min-w-0">
            <span class="block truncate text-xs font-medium text-highlighted" :title="texture.name">{{ texture.name }}</span>
            <span class="block text-xs text-muted tabular-nums">{{ getSize(texture) }}</span>
          </span>
        </button>
      </li>
    </ul>
  </div>
</template>
