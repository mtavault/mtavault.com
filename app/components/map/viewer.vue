<script lang="ts" setup>
import { MAX_AUTO_LOAD_SIZE } from '~/composables/useModelFiles';
import { useMapScene } from '~/composables/useMapScene';
import { formatFileSize } from '~/utils/format';
import type { MapScene, PickedObject, SceneLook } from '~/utils/map/types';
import type { LoadProgress, MapViewer } from '~/utils/map/viewer';

const props = defineProps<{
  /** Where the API has the map, like `/resource/:id` */
  source: string;
  version?: string;
  /** Uses the wheel right away, for a view that was opened on purpose */
  active?: boolean;
}>();

const { loadScene, loadDetails, loadFile } = useMapScene(() => props);

const container = useTemplateRef<HTMLElement>('container');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const isVisible = useElementVisibility(container);
const { isFullscreen, isSupported: canFullscreen, toggle: toggleFullscreen } = useFullscreen(container);
/** In fullscreen, only what is inside of the container is visible */
const portal = computed(() => (isFullscreen.value && container.value) || true);
const isTouch = useMediaQuery('(pointer: coarse)');

const viewer = shallowRef<MapViewer>();
const scene = shallowRef<MapScene>();
const status = ref<'loading' | 'large' | 'ready' | 'error'>('loading');
const loading = ref<LoadProgress>({ progress: 0, missingObjects: 0, hasLamps: false });
const picked = shallowRef<PickedObject>();
/** Stays open for the next object */
const hasProperties = ref(false);
const isBright = ref(false);
const isLit = ref(false);
/** Shows where a script does something */
const hasScriptMarkers = ref(true);
/** Many maps have so much of it that only the road can be seen */
const hasFog = ref(true);
/** Scripts can change the weather at a marker */
const changedLook = shallowRef<SceneLook>();
/** Otherwise, the wheel scrolls the page until someone clicks into the view */
const isActive = ref(false);
/** The mouse looks around without dragging, and can't reach the buttons */
const isCaptured = ref(false);
/** The help is only needed until someone has moved */
const hasMoved = ref(false);
let isUnmounted = false;

const isReady = computed(() => status.value === 'ready');
const isLoaded = computed(() => loading.value.progress === 1);
/** What is missing in the view */
const notice = computed(() => {
  if (!isLoaded.value) return undefined;

  // Only these scripts know what the other files are for
  if (scene.value?.hasProtectedScripts) return 'This map contains protected scripts. Some effects may be missing.';

  return loading.value.missingObjects || scene.value?.unknownFiles ? 'Some objects cannot be displayed.' : undefined;
});
const help = computed(() => {
  if (isTouch.value) return 'Drag to look around. Pinch or use the arrows to move.';

  return isCaptured.value ? 'Use W, A, S and D to move, and hold Shift to move faster. Press F to release the mouse.' : 'Click or press F to look around with the mouse.';
});

/** What the scripts of the map do. They run in the background and can't reach this page. */
const runScripts = async (map: MapScene) => {
  const { applyScripts, hasVisibleScripts } = await import('~/utils/map/scripts/apply');
  if (!hasVisibleScripts(map)) return map;

  try {
    return await applyScripts(map, loadDetails);
  } catch (err) {
    // The map is still complete, except for what the scripts add
    console.warn('Could not run the scripts of this map', err);
    return map;
  }
};

const show = async () => {
  status.value = 'loading';

  try {
    const [{ createMapViewer }, map] = await Promise.all([import('~/utils/map/viewer'), runScripts(scene.value!)]);
    if (isUnmounted || !canvas.value) return;

    scene.value = map;

    viewer.value = createMapViewer(canvas.value, scene.value, {
      onPick: (object) => {
        picked.value = object;
      },
      onCapture: (value) => {
        isCaptured.value = value;
      },
    });
    isLit.value = viewer.value.isNight;
    resize();
    status.value = 'ready';

    await viewer.value.load(loadFile, (progress) => {
      loading.value = progress;
    });
  } catch (err) {
    console.warn('Could not show this map', err);
    status.value = 'error';
  }
};

/** Also when something else closes it */
watch(picked, (object) => {
  if (!object) viewer.value?.clearSelection();
});

const resize = () => {
  if (container.value) viewer.value?.resize(container.value.clientWidth, container.value.clientHeight);
};

const follow = () => {
  if (picked.value?.script) viewer.value?.follow(picked.value.script);
};

const goBack = () => {
  if (picked.value?.script) viewer.value?.goBack(picked.value.script);
};

const toggleLook = () => {
  const look = picked.value?.script?.look;
  changedLook.value = changedLook.value === look ? undefined : look;
  viewer.value?.setLook(changedLook.value ?? scene.value!.look);
};

const toggleScriptMarkers = () => {
  hasScriptMarkers.value = !hasScriptMarkers.value;
  // Would describe something that can't be seen anymore
  if (picked.value?.script) picked.value = undefined;
};

const reset = () => {
  changedLook.value = undefined;
  viewer.value?.resetView();
};

/** The buttons can't be reached while the mouse is captured */
const onKeydown = ({ code, repeat }: KeyboardEvent) => {
  hasMoved.value = true;
  if (code !== 'KeyG' || repeat) return;

  if (picked.value?.isExit) goBack();
  else if (picked.value?.script?.teleport) follow();
  else if (picked.value?.script?.look) toggleLook();
};

/** The same key as in the map editor. Without a selection, it still searches the page. */
const onPropertiesKey = (event: KeyboardEvent) => {
  if (!picked.value) return;

  event.preventDefault();
  if (!event.repeat) hasProperties.value = !hasProperties.value;
};

const move = (direction: number) => {
  viewer.value?.controls.setThrust(direction);
  if (direction) hasMoved.value = true;
};

onMounted(async () => {
  try {
    scene.value = await loadScene();
  } catch {
    status.value = 'error';
    return;
  }

  if (!scene.value.models.length) status.value = 'error';
  else if (scene.value.size > MAX_AUTO_LOAD_SIZE) status.value = 'large';
  else show();
});

useResizeObserver(container, resize);
onClickOutside(container, () => {
  isActive.value = false;
});

watch([viewer, isVisible], () => viewer.value?.setRunning(isVisible.value));
watch([viewer, isLit], () => viewer.value?.setLamps(isLit.value));
watch([viewer, hasScriptMarkers], () => viewer.value?.setScriptMarkers(hasScriptMarkers.value));
watch([viewer, hasFog], () => viewer.value?.setFog(hasFog.value));
watch([viewer, isBright], () => viewer.value?.setBright(isBright.value));
watchEffect(() => {
  if (!viewer.value || !canvas.value) return;

  viewer.value.controls.setWheel(props.active || isActive.value || isFullscreen.value);
  // Swiping up and down still scrolls the page on phones
  canvas.value.style.touchAction = isFullscreen.value ? 'none' : 'pan-y';
});

onBeforeUnmount(() => {
  isUnmounted = true;
  viewer.value?.dispose();
});

defineExpose({
  isReady: computed(() => isReady.value && isLoaded.value),
  capture: () => viewer.value!.capture(),
});
</script>
<template>
  <div ref="container" class="relative aspect-video w-full overflow-hidden rounded-lg bg-elevated ring ring-default" @pointerdown="isActive = true" @keydown.f3="onPropertiesKey">
    <canvas
      ref="canvas"
      tabindex="0"
      class="absolute inset-0 size-full cursor-pointer rounded-lg transition-opacity duration-500 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary active:cursor-grabbing"
      :class="{ 'pointer-events-none opacity-0': !isReady }"
      role="application"
      aria-label="3D view of the map. Use W, A, S and D to move."
      @keydown="onKeydown"
    />

    <div v-if="!isReady" class="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted" role="status">
      <span v-if="status === 'loading'" class="flex items-center gap-2"><UIcon name="fas:spinner-third" class="animate-spin" /> Loading the 3D view</span>
      <UButton v-else-if="status === 'large' && scene" :label="`Load the 3D view (${formatFileSize(scene.size)})`" icon="fas:cube" color="neutral" @click="show" />
      <p v-else>This map cannot be displayed in 3D.</p>
    </div>

    <template v-else>
      <UProgress v-if="!isLoaded" :model-value="loading.progress" :max="1" size="xs" class="absolute inset-x-0 top-0" aria-label="Loading the objects" />
      <p v-else-if="notice" class="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] rounded-lg bg-black/60 px-2.5 py-1.5 text-xs text-white backdrop-blur-sm">{{ notice }}</p>

      <UIcon v-if="isCaptured" name="fas:plus" class="pointer-events-none absolute top-1/2 left-1/2 size-3 -translate-1/2 text-white/80 drop-shadow-sm" />

      <div class="pointer-events-none absolute top-3 right-3 bottom-15 left-3 flex items-end text-xs text-white sm:right-auto sm:bottom-3 sm:max-w-[calc(100%-18rem)]">
        <div v-if="picked" class="pointer-events-auto flex max-h-full min-w-0 flex-col rounded-lg backdrop-blur-sm" :class="hasProperties ? 'bg-black/75' : 'bg-black/60'">
          <MapProperties v-if="hasProperties" :picked="picked" />
          <div class="flex shrink-0 items-center gap-3 py-1.5 pr-1.5 pl-3" role="status">
            <div class="min-w-0">
              <NuxtLink v-if="picked.id" :to="`/objects/${picked.id}`" target="_blank" class="block truncate font-semibold underline-offset-4 hover:underline">{{ picked.name }}</NuxtLink>
              <p v-else class="truncate font-semibold">{{ picked.name }}</p>
              <span class="text-white/70 tabular-nums">{{ picked.detail }}</span>
            </div>
            <UButton v-if="picked.isExit" :label="isCaptured ? 'Go back (G)' : 'Go back'" icon="fas:arrow-left" size="xs" @click="goBack" />
            <UButton v-else-if="picked.script?.teleport" :label="isCaptured ? 'Follow (G)' : 'Follow'" icon="fas:arrow-right" size="xs" @click="follow" />
            <UButton
              v-if="picked.script?.look && !picked.isExit"
              :label="changedLook === picked.script.look ? 'Reset weather' : 'Show weather'"
              icon="fas:cloud-sun"
              color="neutral"
              variant="soft"
              size="xs"
              @click="toggleLook"
            />
            <div class="ml-auto flex gap-1">
              <ModelViewerButton icon="fas:list" label="Properties (F3)" :portal="portal" :is-pressed="hasProperties" @click="hasProperties = !hasProperties" />
              <ModelViewerButton icon="fas:xmark" label="Close" :portal="portal" @click="picked = undefined" />
            </div>
          </div>
        </div>
        <p v-else-if="!hasMoved" class="rounded-lg bg-black/60 px-2.5 py-1.5 backdrop-blur-sm">{{ help }}</p>
      </div>

      <div class="absolute right-3 bottom-3 flex gap-1 rounded-lg bg-black/40 p-1 backdrop-blur-sm">
        <template v-if="isTouch">
          <ModelViewerButton
            v-for="{ icon, label, direction } in [
              { icon: 'fas:arrow-up', label: 'Move forward', direction: 1 },
              { icon: 'fas:arrow-down', label: 'Move back', direction: -1 },
            ]"
            :key="label"
            :icon="icon"
            :label="label"
            :portal="portal"
            class="touch-none select-none"
            @pointerdown="move(direction)"
            @pointerup="move(0)"
            @pointercancel="move(0)"
            @pointerleave="move(0)"
            @contextmenu.prevent
          />
        </template>
        <ModelViewerButton v-if="loading.hasLamps" icon="fas:lightbulb" label="Lights" :portal="portal" :is-pressed="isLit" @click="isLit = !isLit" />
        <ModelViewerButton v-if="viewer?.hasScriptMarkers" icon="fas:location-dot" label="Script markers" :portal="portal" :is-pressed="hasScriptMarkers" @click="toggleScriptMarkers" />
        <ModelViewerButton icon="fas:cloud-fog" label="Fog" :portal="portal" :is-pressed="hasFog" @click="hasFog = !hasFog" />
        <ModelViewerButton icon="fas:sun" label="Brighter" :portal="portal" :is-pressed="isBright" @click="isBright = !isBright" />
        <ModelViewerButton icon="fas:arrow-rotate-left" label="Back to the start" :portal="portal" @click="reset" />
        <ModelViewerButton
          v-if="canFullscreen"
          :icon="isFullscreen ? 'fas:compress' : 'fas:expand'"
          :label="isFullscreen ? 'Leave fullscreen' : 'Fullscreen'"
          :portal="portal"
          @click="toggleFullscreen"
        />
      </div>
    </template>
  </div>
</template>
