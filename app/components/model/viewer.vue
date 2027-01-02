<script lang="ts" setup>
import { MAX_AUTO_LOAD_SIZE, useModelFiles, type ModelEntry, type ModelSource } from '~/composables/useModelFiles';
import { formatFileSize } from '~/utils/format';
import type { ColorStyleName } from '~/utils/map/color-styles';
import type { DffModel } from '~/utils/model/dff';
import { DEFAULT_PAINT } from '~/utils/model/paint';
import { DEFAULT_SCENERY, SCENERIES, WET_SCENERIES, type SceneryName } from '~/utils/model/scenery';
import { areVariants } from '~/utils/model/skins';
import type { TextureImage } from '~/utils/model/txd';
import type { ModelViewer } from '~/utils/model/viewer';

const props = defineProps<{
  /** Where the API has the model, like `/resource/:id`, or a single model */
  source: string | ModelSource;
  /** Doesn't turn the model on its own */
  still?: boolean;
}>();
const emit = defineEmits<{ empty: [] }>();

const { getModels, loadModel, loadTextures, gameFilesUrl } = useModelFiles(() => props.source);

const container = useTemplateRef<HTMLElement>('container');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const isVisible = useElementVisibility(container);
const { isFullscreen, isSupported: canFullscreen, toggle: toggleFullscreen } = useFullscreen(container);
/** In fullscreen, only what is inside of the container is visible */
const portal = computed(() => (isFullscreen.value && container.value) || true);
const reducedMotion = usePreferredReducedMotion();
const toast = useToast();

const viewer = shallowRef<ModelViewer>();
const models = ref<ModelEntry[]>([]);
const selectedPath = ref<string>();
const shownPath = ref<string>();
const status = ref<'loading' | 'large' | 'ready' | 'empty' | 'error'>('loading');
const shownDff = shallowRef<DffModel>();
const skinIndex = ref(0);
const isLoadingSkin = ref(false);
const isWireframe = ref(false);
const hasLamps = ref(false);
/** Undefined until someone uses the switch */
const pickedLight = ref<boolean>();
const hasWheels = ref(false);
const hasPaint = ref(false);
const paint = ref(DEFAULT_PAINT);
const colorStyle = ref<ColorStyleName>('none');
const hasVignette = ref(false);
const hasReflectiveRoads = ref(false);
const hasDepthOfField = ref(false);
/** Only for vehicles, everything else is always in the plain room */
const scene = ref<SceneryName | 'room'>('room');
const hasScenes = ref(false);
const isLoadingScene = ref(false);
const isVehicle = ref(false);
/** In the plain room, there is nothing that could be out of focus */
const hasBackground = computed(() => isVehicle.value && scene.value !== 'room');
const canBeWet = computed(() => isVehicle.value && WET_SCENERIES.includes(scene.value));
/** Objects with lamps are made for the night, but vehicles look better during the day */
const isLit = computed(() => pickedLight.value ?? (hasLamps.value && !isVehicle.value));
const isAnimated = computed(() => reducedMotion.value !== 'reduce');
const canSpin = computed(() => !props.still && isAnimated.value);
const isDriving = ref(canSpin.value);
/** Solid in every state, the normal colors would let the scene shine through */
const SELECT_CLASS =
  'max-w-full bg-(--surface-solid) shadow-lg ring shadow-black/40 ring-accented hover:bg-[color-mix(in_oklab,var(--surface-tint)_18%,var(--ui-bg))] focus:bg-[color-mix(in_oklab,var(--surface-tint)_18%,var(--ui-bg))] disabled:bg-(--surface-solid) disabled:opacity-100';
/** The wheel scrolls the page until someone clicks into the view */
const isActive = ref(false);
let isUnmounted = false;
let shownName: string | undefined;
/** Other variants of the model start with this skin too if they have it */
let pickedSkin: string | undefined;

const selected = computed(() => models.value.find((model) => model.path === selectedPath.value));
const shown = computed(() => models.value.find((model) => model.path === shownPath.value));
const isReady = computed(() => status.value === 'ready');
/** The previous model stays visible until the selected one is loaded */
const isSwitching = computed(() => isReady.value && selected.value !== shown.value);

const modelLabel = computed(() => (areVariants(models.value) ? 'Variant' : 'Model'));
const modelItems = computed(() => [{ type: 'label' as const, label: modelLabel.value }, ...models.value.map(({ path, label }) => ({ value: path, label }))]);

const skins = computed(() => shown.value?.skins ?? []);
const skinItems = computed(() => [{ type: 'label' as const, label: 'Skin' }, ...skins.value.map(({ name }, index) => ({ value: index, label: name }))]);

const sceneItems = [{ type: 'label' as const, label: 'Scene' }, ...SCENERIES.map(({ name, label }) => ({ value: name, label })), { value: 'room' as const, label: 'Studio' }];

const createViewer = async () => {
  const { createModelViewer } = await import('~/utils/model/viewer');
  if (isUnmounted || viewer.value || !canvas.value || status.value === 'empty') return;

  const created = createModelViewer(canvas.value);
  created.controls.addEventListener('start', () => {
    created.controls.autoRotate = false;
  });
  viewer.value = created;
  resize();
};

/** Leaves only the room */
const clearScene = () => {
  viewer.value?.empty();
  shownPath.value = undefined;
};

const showScene = async (name: SceneryName | 'room') => {
  if (!viewer.value || isLoadingScene.value) return;

  const previous = scene.value;
  scene.value = name;
  isLoadingScene.value = true;

  try {
    await viewer.value.setScenery(name === 'room' ? undefined : name, gameFilesUrl, isAnimated.value);
    hasScenes.value = true;
  } catch (err) {
    console.warn('Could not show the scene', err);
    scene.value = previous;
    // The vehicle is worth looking at without the first one too
    if (hasScenes.value) toast.add({ title: 'Could not load the scene', description: 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isLoadingScene.value = false;
  }
};

/** Returns false if something else was selected in the meantime */
const draw = async (dff: DffModel, images: Map<string, TextureImage>, isWanted: () => boolean, isSameModel = false) => {
  if (!viewer.value || !isWanted()) return false;

  const prepared = await viewer.value.prepare(dff, images);
  if (isUnmounted || !isWanted()) {
    viewer.value.discard(prepared);
    return false;
  }

  // The empty room doesn't turn, so the model always appears from the same side
  if (!shownPath.value) viewer.value.controls.autoRotate = canSpin.value;

  const features = viewer.value.show(prepared, { isSameModel, isAnimated: isAnimated.value });
  hasWheels.value = features.hasWheels;
  hasPaint.value = features.hasPaint;
  hasLamps.value = features.hasLamps;
  isVehicle.value = features.isVehicle;
  viewer.value.setWireframe(isWireframe.value);
  viewer.value.setLamps(isLit.value);
  if (features.isVehicle && !hasScenes.value) showScene(DEFAULT_SCENERY);

  return true;
};

const show = async (model: ModelEntry) => {
  const name = model.name.toLowerCase();
  const isVariant = name === shownName;
  const wantedSkin = isVariant ? pickedSkin : undefined;

  if (!isReady.value) status.value = 'loading';

  try {
    const [loaded] = await Promise.all([loadModel(model, wantedSkin), createViewer()]);
    if (!(await draw(loaded.dff, loaded.images, () => selected.value === model, isVariant))) return;

    shownDff.value = loaded.dff;
    shownName = name;
    shownPath.value = model.path;
    pickedSkin = wantedSkin;
    model.skins = loaded.skins;
    skinIndex.value = loaded.skinIndex;
    status.value = 'ready';
  } catch (err) {
    if (selected.value !== model) return;

    console.warn('Could not show this model', err);
    clearScene();
    status.value = 'error';
  }
};

const showSkin = async (index: number) => {
  const model = shown.value;
  const skin = model?.skins[index];
  if (!skin || index === skinIndex.value || isSwitching.value) return;

  isLoadingSkin.value = true;

  try {
    const images = await loadTextures(skin);
    if (!shownDff.value) return;

    if (!(await draw(shownDff.value, images, () => shown.value === model && isReady.value, true))) return;

    skinIndex.value = index;
    pickedSkin = skin.name;
  } catch (err) {
    console.warn('Could not show this skin', err);
    toast.add({ title: `Could not load ${skin.name}`, description: 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isLoadingSkin.value = false;
  }
};

/** Back to how it looked at first, moving the model has stopped the spin */
const reset = () => {
  if (!viewer.value) return;

  viewer.value.resetView();
  viewer.value.controls.autoRotate = canSpin.value;
};

const resize = () => {
  if (container.value) viewer.value?.resize(container.value.clientWidth, container.value.clientHeight);
};

/** There is nothing to show, like in a zip that only has textures */
const hide = () => {
  status.value = 'empty';
  emit('empty');
  viewer.value?.dispose();
  viewer.value = undefined;
};

onMounted(async () => {
  // Without waiting for the model. Showing it tries this again and tells if it doesn't work.
  createViewer().catch(() => {});

  try {
    models.value = await getModels();
  } catch {
    status.value = 'error';
    return;
  }

  if (models.value.length) selectedPath.value = models.value[0]!.path;
  else hide();
});

watch(selected, (model) => {
  if (!model) return;

  if (model === shown.value) {
    status.value = 'ready';
  } else if (model.size > MAX_AUTO_LOAD_SIZE) {
    clearScene();
    status.value = 'large';
  } else {
    show(model);
  }
});

useResizeObserver(container, resize);
onClickOutside(container, () => {
  isActive.value = false;
});

watchEffect(() => viewer.value?.setLoading(status.value === 'loading' && isAnimated.value));
watch([viewer, isVisible], () => viewer.value?.setRunning(isVisible.value));
watch(isWireframe, (value) => viewer.value?.setWireframe(value));
watch([viewer, paint], () => viewer.value?.setPaint(paint.value));
watch([viewer, colorStyle], () => viewer.value?.setColorStyle(colorStyle.value));
watch([viewer, hasVignette], () => viewer.value?.setVignette(hasVignette.value));
watch([viewer, hasReflectiveRoads, canBeWet], () => viewer.value?.setReflectiveRoads(hasReflectiveRoads.value && canBeWet.value));
watch([viewer, hasDepthOfField, hasBackground], () => viewer.value?.setDepthOfField(hasDepthOfField.value && hasBackground.value));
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

defineExpose({
  isReady: computed(() => isReady.value && !isSwitching.value && !isLoadingSkin.value && !isLoadingScene.value),
  capture: () => viewer.value!.capture(),
});
</script>
<template>
  <div v-if="status !== 'empty'" ref="container" class="relative aspect-video w-full overflow-hidden rounded-lg bg-elevated ring ring-default" @pointerdown="isActive = true">
    <canvas
      ref="canvas"
      class="absolute inset-0 size-full cursor-grab transition-opacity duration-500 active:cursor-grabbing"
      :class="{ 'pointer-events-none': !isReady, 'opacity-0': !viewer }"
      role="img"
      :aria-label="`3D view of ${selected?.name ?? 'the model'}`"
    />

    <div v-if="!isReady" class="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted" role="status">
      <span v-if="status === 'loading'" class="sr-only">Loading the 3D view</span>
      <UButton v-else-if="status === 'large' && selected" :label="`Load the 3D view (${formatFileSize(selected.size)})`" icon="fas:cube" color="neutral" @click="show(selected)" />
      <p v-else>This model cannot be displayed in 3D.</p>
    </div>

    <div class="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-2">
      <USelect v-if="models.length > 1" v-model="selectedPath" :items="modelItems" :portal="portal" :loading="isSwitching" icon="fas:cube" :aria-label="modelLabel" :class="SELECT_CLASS" />
      <USelect
        v-if="isReady && skins.length > 1"
        :model-value="skinIndex"
        :items="skinItems"
        :portal="portal"
        :loading="isLoadingSkin"
        :disabled="isLoadingSkin || isSwitching"
        icon="fas:palette"
        aria-label="Skin"
        :class="SELECT_CLASS"
        @update:model-value="showSkin"
      />
      <USelect
        v-if="isReady && isVehicle && hasScenes"
        :model-value="scene"
        :items="sceneItems"
        :portal="portal"
        :loading="isLoadingScene"
        :disabled="isLoadingScene"
        icon="fas:road"
        aria-label="Scene"
        :class="SELECT_CLASS"
        @update:model-value="showScene"
      />
    </div>

    <template v-if="isReady">
      <div class="glass scene-panel absolute right-3 bottom-3 flex items-center gap-1 p-1">
        <ModelViewerButton icon="fas:plus" label="Zoom in" :portal="portal" class="max-sm:hidden" @click="viewer?.zoom(1)" />
        <ModelViewerButton icon="fas:minus" label="Zoom out" :portal="portal" class="max-sm:hidden" @click="viewer?.zoom(-1)" />
        <ModelViewerButton icon="fas:arrow-rotate-left" label="Reset the view" :portal="portal" @click="reset" />
        <USeparator orientation="vertical" class="h-5" />
        <ModelPaintButton v-if="hasPaint" v-model="paint" :portal="portal" />
        <ModelViewerButton v-if="hasLamps" icon="fas:lightbulb" label="Lights" :portal="portal" :is-pressed="isLit" @click="pickedLight = !isLit" />
        <ModelViewerButton v-if="hasWheels" icon="fas:tire" label="Drive" :portal="portal" :is-pressed="isDriving" @click="isDriving = !isDriving" />
        <ModelViewerButton icon="fas:draw-polygon" label="Wireframe" :portal="portal" :is-pressed="isWireframe" @click="isWireframe = !isWireframe" />
        <UPopover :portal="portal" :content="{ side: 'top', align: 'end' }" :ui="{ content: 'z-502 flex min-w-48 flex-col gap-3 p-4' }">
          <ModelViewerButton icon="fas:wand-magic-sparkles" label="Shaders" :portal="portal" />
          <template #content>
            <ModelShaderSettings
              v-model:color-style="colorStyle"
              v-model:vignette="hasVignette"
              v-model:reflective-roads="hasReflectiveRoads"
              v-model:depth-of-field="hasDepthOfField"
              :has-reflective-roads="canBeWet"
              :has-depth-of-field="hasBackground"
              :portal="portal"
            />
          </template>
        </UPopover>
        <template v-if="canFullscreen">
          <USeparator orientation="vertical" class="h-5" />
          <ModelViewerButton :icon="isFullscreen ? 'fas:compress' : 'fas:expand'" :label="isFullscreen ? 'Leave fullscreen' : 'Fullscreen'" :portal="portal" @click="toggleFullscreen" />
        </template>
      </div>
    </template>
  </div>
</template>
