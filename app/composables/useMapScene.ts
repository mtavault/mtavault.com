import { useFilesLink } from '~/composables/useFilesLink';
import type { LoadDetails, LoadFile, MapScene, SceneDetails } from '~/utils/map/types';

/** Browsers keep the answer for a while. Raise this when its content changes, the viewer could get an old one otherwise. */
const SCENE_FORMAT = 5;

/** Reads what a map looks like. The objects of the game come from the CDN, and its own ones out of the zip. */
export function useMapScene(getMap: () => { source: string; version?: string }) {
  const gameFilesUrl = `${useRuntimeConfig().public.cdn.replace(/\/$/, '')}/.sa-models`;
  const files = useFilesLink(getMap);

  const loadScene = () => files.loadJson<MapScene>('scene', { format: SCENE_FORMAT });

  const loadDetails: LoadDetails = (ids, looks) => files.loadJson<SceneDetails>('scene/details', { format: SCENE_FORMAT, ids: ids.join(), looks: looks.join() });

  const loadFile: LoadFile = ({ path, checksum }) =>
    checksum === undefined ? $fetch<ArrayBuffer>(`${gameFilesUrl}/${encodeURIComponent(path)}`, { responseType: 'arrayBuffer' }) : files.loadFile({ path });

  return { loadScene, loadDetails, loadFile };
}
