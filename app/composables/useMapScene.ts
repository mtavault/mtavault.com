import type { LoadDetails, LoadFile, MapScene, SceneDetails } from '~/utils/map/types';

/** Browsers keep the answer for a day. Raise this when its content changes, the viewer would get an old one otherwise. */
const SCENE_FORMAT = 5;

/** Reads what a map looks like. The objects of the game come from the CDN, and its own ones out of the zip. */
export function useMapScene(getMap: () => { source: string; version?: string }) {
  const { $api } = useNuxtApp();
  const gameFilesUrl = `${useRuntimeConfig().public.cdn.replace(/\/$/, '')}/.sa-models`;

  const loadScene = () => {
    const { source, version } = getMap();

    return $api<MapScene>(`${source}/scene`, { query: { version, format: SCENE_FORMAT } });
  };

  const loadDetails: LoadDetails = (ids, looks) => {
    const { source, version } = getMap();

    return $api<SceneDetails>(`${source}/scene/details`, { query: { version, format: SCENE_FORMAT, ids: ids.join(), looks: looks.join() } });
  };

  const loadFile: LoadFile = ({ path, checksum }) => {
    const { source, version } = getMap();
    if (checksum === undefined) return $fetch<ArrayBuffer>(`${gameFilesUrl}/${encodeURIComponent(path)}`, { responseType: 'arrayBuffer' });

    return $api<ArrayBuffer>(`${source}/files/content`, { query: { path, checksum, version }, responseType: 'arrayBuffer' });
  };

  return { loadScene, loadDetails, loadFile };
}
