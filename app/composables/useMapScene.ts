import { useFilesLink } from '~/composables/useFilesLink';
import { MAX_AUTO_LOAD_SIZE } from '~/composables/useModelFiles';
import { whenAborted } from '~/utils/abort';
import type { LoadDetails, LoadFile, MapScene, SceneDetails } from '~/utils/map/types';

/** Browsers keep the answer for a while. Raise this when its content changes, the viewer could get an old one otherwise. */
const SCENE_FORMAT = 9;

/** Has the shape of a photo, which is larger */
const PREVIEW_SIZE = { width: 640, height: 360 };

/** Reads what a map looks like. The objects of the game come from the CDN, and its own ones out of the zip. */
export function useMapScene(getMap: () => { source: string; version?: string }) {
  const gameFilesUrl = `${useRuntimeConfig().public.cdn.replace(/\/$/, '')}/.sa-models`;
  const files = useFilesLink(getMap);

  const loadScene = () => files.loadJson<MapScene>('scene', { format: SCENE_FORMAT });

  const loadDetails: LoadDetails = (ids, looks) => files.loadJson<SceneDetails>('scene/details', { format: SCENE_FORMAT, ids: ids.join(), looks: looks.join() });

  const loadFile: LoadFile = ({ path, checksum }) => (checksum === undefined ? $fetch<ArrayBuffer>(`${gameFilesUrl}/${encodeURI(path)}`, { responseType: 'arrayBuffer' }) : files.loadFile({ path }));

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

  /** Creates a thumbnail of the start without showing the map, returns nothing if there is too much or nothing to show */
  const captureMap = async (signal: AbortSignal, onProgress: (progress: number) => void) => {
    const scene = await loadScene();
    if (!scene.models.length || scene.size > MAX_AUTO_LOAD_SIZE) return;

    const [{ createMapViewer }, map] = await Promise.all([import('~/utils/map/viewer'), runScripts(scene)]);
    signal.throwIfAborted();

    const viewer = createMapViewer(document.createElement('canvas'), map, { onPick: () => {}, onCapture: () => {} });

    try {
      viewer.resize(PREVIEW_SIZE.width, PREVIEW_SIZE.height);
      viewer.setLamps(viewer.isNight);
      await Promise.race([viewer.load(loadFile, ({ progress }) => onProgress(progress)), whenAborted(signal)]);
      viewer.showWithoutVehicles();

      return await viewer.capture();
    } finally {
      viewer.dispose();
    }
  };

  return { loadScene, loadDetails, loadFile, runScripts, captureMap };
}
