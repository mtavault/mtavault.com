import type { Vector3 } from 'three';
import { createTextureLoader } from '../model/build';
import type { DffModel } from '../model/dff';
import { parseModelFile } from '../model/parser';
import type { TextureImage } from '../model/txd';
import { PLACE_SIZE } from './places';
import type { LoadFile, SceneFile, SceneModel } from './types';

const PARALLEL_MODELS = 8;

type Textures = Map<string, TextureImage>;
export type LoadedModel = { model: SceneModel; dff: DffModel; getTexture: ReturnType<typeof createTextureLoader> };

type Options = {
  loadFile: LoadFile;
  origin: Vector3;
  isWanted: () => boolean;
  /** `loaded` is missing if the files of the model are not available */
  onModel: (model: SceneModel, loaded?: LoadedModel) => Promise<void>;
};

/** Starts with what is closest to the origin */
export async function loadModels(models: SceneModel[], { loadFile, origin, isWanted, onModel }: Options) {
  const queue = models.map((model) => ({ model, distance: getDistance(model, origin) })).sort((a, b) => a.distance - b.distance);
  const textures = createCache((file) => loadFile(file).then((buffer) => parseModelFile('txd', buffer)));
  const dffs = createCache((file) => loadFile(file).then((buffer) => parseModelFile('dff', buffer)));
  const loaders = new Map<string, LoadedModel['getTexture']>();

  /** Models with the same files share their textures */
  const getLoader = async (files: SceneFile[]) => {
    // The object is still worth looking at without its textures
    const images: Textures[] = await Promise.all(files.map((file) => textures(file).catch(() => new Map())));
    const key = files.map(getKey).join();
    const loader = loaders.get(key) ?? createTextureLoader(new Map(images.flatMap((image) => [...image])));
    loaders.set(key, loader);

    return loader;
  };

  const loadNext = async () => {
    for (let next = queue.shift(); next && isWanted(); next = queue.shift()) {
      const { model } = next;
      const loaded = await Promise.all([dffs(model.dff), getLoader(model.txds)]).then(
        ([dff, getTexture]) => ({ model, dff, getTexture }),
        () => undefined,
      );
      if (isWanted()) await onModel(model, loaded);
    }
  };

  await Promise.all(Array.from({ length: PARALLEL_MODELS }, loadNext));
}

const getKey = ({ path, checksum }: SceneFile) => `${path}/${checksum}`;

/** Every file is only loaded once */
function createCache<T>(load: (file: SceneFile) => Promise<T>) {
  const loading = new Map<string, Promise<T>>();

  return (file: SceneFile) => {
    const existing = loading.get(getKey(file)) ?? load(file);
    loading.set(getKey(file), existing);

    return existing;
  };
}

function getDistance({ places }: SceneModel, { x, y, z }: Vector3) {
  let closest = Infinity;
  for (let i = 0; i < places.length; i += PLACE_SIZE) closest = Math.min(closest, Math.hypot(places[i]! - x, places[i + 1]! - y, places[i + 2]! - z));

  return closest;
}
