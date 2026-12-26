<script lang="ts" setup>
import { MAX_AUTO_LOAD_SIZE, MODEL_THUMBNAIL, useModelFiles, type ModelEntry } from '~/composables/useModelFiles';
import { formatFileSize } from '~/utils/format';
import type { ModelViewer } from '~/utils/model/viewer';

const props = defineProps<{
  /** Where the files of the model are listed */
  filesUrl: string;
  /** Doesn't turn the model on its own */
  still?: boolean;
}>();

const { getModels, loadModel } = useModelFiles(() => props.filesUrl);

const container = useTemplateRef<HTMLElement>('container');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const isVisible = useElementVisibility(container);
const { isFullscreen, isSupported: canFullscreen, toggle: toggleFullscreen } = useFullscreen(container);
const reducedMotion = usePreferredReducedMotion();

const viewer = shallowRef<ModelViewer>();
const models = ref<ModelEntry[]>([]);
const selectedPath = ref<string>();
const status = ref<'loading' | 'large' | 'ready' | 'empty' | 'error'>('loading');
const triangles = ref(0);
const isWireframe = ref(false);
const hasLamps = ref(false);
const isLit = ref(false);
const hasWheels = ref(false);
const isDriving = ref(!props.still && reducedMotion.value !== 'reduce');
/** The wheel scrolls the page until someone clicks into the view */
const isActive = ref(false);
let isUnmounted = false;

const selected = computed(() => models.value.find((model) => model.path === selectedPath.value));
const modelItems = computed(() => models.value.map(({ path, name }) => ({ value: path, label: name })));

const createViewer = async () => {
  const { createModelViewer } = await import('~/utils/model/viewer');
  if (isUnmounted || viewer.value || !canvas.value) return;

  const created = createModelViewer(canvas.value);
  created.controls.autoRotate = !props.still && reducedMotion.value !== 'reduce';
  created.controls.addEventListener('start', () => {
    created.controls.autoRotate = false;
  });
  viewer.value = created;
};

const show = async (model: ModelEntry) => {
  status.value = 'loading';

  try {
    const [{ dff, images }] = await Promise.all([loadModel(model), createViewer()]);
    // Another model could have been selected in the meantime
    if (!viewer.value || selected.value !== model) return;

    resize();
    const shown = viewer.value.show(dff, images);
    triangles.value = shown.triangles;
    hasWheels.value = shown.hasWheels;
    hasLamps.value = shown.hasLamps;
    viewer.value.setWireframe(isWireframe.value);
    viewer.value.setLamps(isLit.value);
    status.value = 'ready';
  } catch (err) {
    if (selected.value !== model) return;

    console.warn('Could not show this model', err);
    status.value = 'error';
  }
};

const resize = () => {
  if (container.value) viewer.value?.resize(container.value.clientWidth, container.value.clientHeight);
};

onMounted(async () => {
  try {
    models.value = await getModels();
  } catch {
    status.value = 'error';
    return;
  }

  if (models.value.length) selectedPath.value = models.value[0]!.path;
  else status.value = 'empty';
});

watch(selected, (model) => {
  if (!model) return;

  if (model.size > MAX_AUTO_LOAD_SIZE) status.value = 'large';
  else show(model);
});

useResizeObserver(container, resize);
onClickOutside(container, () => {
  isActive.value = false;
});

watch([viewer, isVisible], () => viewer.value?.setRunning(isVisible.value));
watch(isWireframe, (value) => viewer.value?.setWireframe(value));
watch(isLit, (value) => viewer.value?.setLamps(value));
watch([viewer, isDriving], () => viewer.value?.setDriving(isDriving.value));
watchEffect(() => {
  if (!viewer.value || !canvas.value) return;

  viewer.value.controls.enableZoom = isActive.value || isFullscreen.value;
  // Swiping up and down still scrolls the page on phones
  canvas.value.style.touchAction = isFullscreen.value ? 'none' : 'pan-y';
});

onBeforeUnmount(() => {
  isUnmounted = true;
  viewer.value?.dispose();
});

const isReady = computed(() => status.value === 'ready');

defineExpose({ isReady, capture: () => viewer.value!.capture(MODEL_THUMBNAIL.width, MODEL_THUMBNAIL.height) });
</script>
<template>
  <div v-if="status !== 'empty'" ref="container" class="relative aspect-video w-full overflow-hidden rounded-lg bg-elevated ring ring-default" @pointerdown="isActive = true">
    <canvas
      ref="canvas"
      class="absolute inset-0 size-full cursor-grab transition-opacity active:cursor-grabbing"
      :class="{ 'pointer-events-none opacity-0': !isReady }"
      role="img"
      :aria-label="`3D view of ${selected?.name ?? 'the model'}`"
    />

    <div v-if="!isReady" class="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted" role="status">
      <UIcon v-if="status === 'loading'" name="fas:spinner-third" class="size-8 animate-spin" aria-label="Loading the 3D view" />
      <UButton v-else-if="status === 'large' && selected" :label="`Load the 3D view (${formatFileSize(selected.size)})`" icon="fas:cube" color="neutral" @click="show(selected)" />
      <p v-else>This model can't be shown in 3D.</p>
    </div>

    <USelect v-if="models.length > 1" v-model="selectedPath" :items="modelItems" aria-label="Model" class="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] bg-(--surface-solid)" />

    <template v-if="isReady">
      <p class="pointer-events-none absolute bottom-3 left-4 text-xs text-white/60 tabular-nums max-sm:hidden">{{ triangles.toLocaleString('en-US') }} triangles</p>

      <div class="absolute right-3 bottom-3 flex gap-1 rounded-lg bg-black/40 p-1 backdrop-blur-sm">
        <UButton icon="fas:plus" color="neutral" variant="ghost" size="sm" class="max-sm:hidden" aria-label="Zoom in" title="Zoom in" @click="viewer?.zoom(1)" />
        <UButton icon="fas:minus" color="neutral" variant="ghost" size="sm" class="max-sm:hidden" aria-label="Zoom out" title="Zoom out" @click="viewer?.zoom(-1)" />
        <UButton icon="fas:arrow-rotate-left" color="neutral" variant="ghost" size="sm" aria-label="Reset the view" title="Reset the view" @click="viewer?.resetView()" />
        <UButton v-if="hasLamps" icon="fas:lightbulb" color="neutral" :variant="isLit ? 'soft' : 'ghost'" size="sm" aria-label="Lights" title="Lights" :aria-pressed="isLit" @click="isLit = !isLit" />
        <UButton
          v-if="hasWheels"
          icon="fas:tire"
          color="neutral"
          :variant="isDriving ? 'soft' : 'ghost'"
          size="sm"
          aria-label="Turn the wheels"
          title="Turn the wheels"
          :aria-pressed="isDriving"
          @click="isDriving = !isDriving"
        />
        <UButton
          icon="fas:draw-polygon"
          color="neutral"
          :variant="isWireframe ? 'soft' : 'ghost'"
          size="sm"
          aria-label="Wireframe"
          title="Wireframe"
          :aria-pressed="isWireframe"
          @click="isWireframe = !isWireframe"
        />
        <UButton
          v-if="canFullscreen"
          :icon="isFullscreen ? 'fas:compress' : 'fas:expand'"
          color="neutral"
          variant="ghost"
          size="sm"
          :aria-label="isFullscreen ? 'Leave fullscreen' : 'Fullscreen'"
          :title="isFullscreen ? 'Leave fullscreen' : 'Fullscreen'"
          @click="toggleFullscreen"
        />
      </div>
    </template>
  </div>
</template>
