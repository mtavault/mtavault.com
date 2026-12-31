import { DEFAULT_SCENERY } from '~/utils/model/scenery';
import { areSkins, findSkins, getFileName, getModelLabels, sortModels, toSkins, type ModelFile, type ModelSkin } from '~/utils/model/skins';

/** The size is the one of the model with its first skin */
export type ModelEntry = { path: string; name: string; label: string; size: number; skins: ModelSkin[] };

/** One model out of a list of files that is already loaded */
export type ModelSource = { files: ModelFile[]; path: string; getUrl: (path: string) => string };

/** Also sharp on screens with a high resolution */
export const MODEL_THUMBNAIL = { width: 2560, height: 1440 };

/** Larger models are only loaded when someone asks for it */
export const MAX_AUTO_LOAD_SIZE = 25 * 1024 * 1024;

const isType = (file: ModelFile, type: string) => file.path.toLowerCase().endsWith(`.${type}`);

/** Reads the 3D files of an upload, the API takes them out of the zip. The source is an address that lists the files of a model, or a single one. */
export const useModelFiles = (getSource: () => string | ModelSource) => {
  const { $api } = useNuxtApp();
  /** Models and textures of the game. The address can end with a slash. */
  const gameFilesUrl = `${useRuntimeConfig().public.cdn.replace(/\/$/, '')}/.sa-models`;
  /** Browsers keep the files for a day, a new version of a file needs another address */
  const checksums = new Map<string, number | undefined>();

  const getModels = async (): Promise<ModelEntry[]> => {
    const source = getSource();
    const files = typeof source === 'string' ? await $api<ModelFile[]>(source) : source.files;
    for (const { path, checksum } of files) checksums.set(path, checksum);

    const models = sortModels(files.filter((file) => isType(file, 'dff')));
    const textures = files.filter((file) => isType(file, 'txd'));

    const labels = getModelLabels(models);

    const entries = models.map((file, index) => {
      const skins = findSkins(file, models, textures);
      const usedTextures = textures.filter((texture) => skins[0]!.textures.includes(texture.path));
      const size = usedTextures.reduce((sum, texture) => sum + texture.size, file.size);

      return { path: file.path, name: getFileName(file.path), label: labels[index]!, size, skins };
    });

    return typeof source === 'string' ? entries : entries.filter(({ path }) => path === source.path);
  };

  const readFile = (path: string) => {
    const source = getSource();
    if (typeof source !== 'string') return $api<ArrayBuffer>(source.getUrl(path), { responseType: 'arrayBuffer' });

    return $api<ArrayBuffer>(`${source}/content`, { query: { path, checksum: checksums.get(path) }, responseType: 'arrayBuffer' });
  };

  const readTextures = async (path: string) => {
    const [{ parseModelFile }, txd] = await Promise.all([import('~/utils/model/parser'), readFile(path)]);

    return parseModelFile('txd', txd);
  };

  const readModel = async (path: string) => {
    const [{ parseModelFile }, dff] = await Promise.all([import('~/utils/model/parser'), readFile(path)]);

    return parseModelFile('dff', dff);
  };

  const loadTextures = async ({ textures }: ModelSkin) => {
    const files = await Promise.all(textures.map(readTextures));

    return new Map(files.flatMap((file) => [...file]));
  };

  /**
   * Loads the first skin if there is none with the wanted name.
   * Files without a matching name can turn out to be skins too, which only their content tells.
   */
  const loadModel = async ({ path, skins }: ModelEntry, wantedSkin?: string) => {
    const findIndex = (items: ModelSkin[]) =>
      Math.max(
        items.findIndex(({ name }) => name === wantedSkin),
        0,
      );
    const { textures } = skins[findIndex(skins)]!;
    const [dff, ...files] = await Promise.all([readModel(path), ...textures.map(readTextures)]);
    const isSplit = areSkins(files);
    const loadedSkins = isSplit ? toSkins(textures) : skins;
    const skinIndex = findIndex(loadedSkins);

    return {
      dff,
      images: isSplit ? files[skinIndex]! : new Map(files.flatMap((file) => [...file])),
      skins: loadedSkins,
      skinIndex,
    };
  };

  /** Creates a thumbnail without showing the model, returns nothing if it can't be shown in 3D */
  const captureModel = async () => {
    const [model] = await getModels();
    if (!model || model.size > MAX_AUTO_LOAD_SIZE) return;

    const [{ createModelViewer }, { dff, images }] = await Promise.all([import('~/utils/model/viewer'), loadModel(model)]);
    const viewer = createModelViewer(document.createElement('canvas'));

    try {
      viewer.resize(MODEL_THUMBNAIL.width / 4, MODEL_THUMBNAIL.height / 4);
      const { isVehicle } = viewer.show(await viewer.prepare(dff, images));
      // The plain room is good enough if the scenery is not available
      if (isVehicle) await viewer.setScenery(DEFAULT_SCENERY, gameFilesUrl).catch(() => {});

      return await viewer.capture(MODEL_THUMBNAIL.width, MODEL_THUMBNAIL.height);
    } finally {
      viewer.dispose();
    }
  };

  return { getModels, loadModel, loadTextures, captureModel, gameFilesUrl };
};
