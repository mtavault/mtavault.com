type ModelFile = { path: string; size: number };

/** A model with the textures it could need, the size is the one of all its files */
export type ModelEntry = { path: string; name: string; size: number; textures: string[] };

export const MODEL_THUMBNAIL = { width: 1600, height: 900 };

/** Larger models are only loaded when someone asks for it */
export const MAX_AUTO_LOAD_SIZE = 25 * 1024 * 1024;

const getFolder = (path: string) => path.slice(0, path.lastIndexOf('/') + 1).toLowerCase();
const getName = (path: string) =>
  path
    .split('/')
    .at(-1)!
    .replace(/\.\w+$/, '');
const isType = (file: ModelFile, type: string) => file.path.toLowerCase().endsWith(`.${type}`);

/** Textures usually have the same name as their model. If not, they are somewhere next to it. */
const findTextures = (model: ModelFile, textures: ModelFile[]) => {
  const name = getName(model.path).toLowerCase();
  const sameFolder = textures.filter((file) => getFolder(file.path) === getFolder(model.path));
  const sameName = [...sameFolder, ...textures].find((file) => getName(file.path).toLowerCase() === name);
  if (sameName) return [sameName];

  return sameFolder.length ? sameFolder : textures;
};

/** Reads the 3D files of an uploaded model, the API takes them out of the zip */
export const useModelFiles = (filesUrl: () => string) => {
  const { $api } = useNuxtApp();

  const getModels = async (): Promise<ModelEntry[]> => {
    const files = await $api<ModelFile[]>(filesUrl());
    const textures = files.filter((file) => isType(file, 'txd'));

    return files
      .filter((file) => isType(file, 'dff'))
      .map((file) => {
        const own = findTextures(file, textures);

        return { path: file.path, name: getName(file.path), size: own.reduce((sum, texture) => sum + texture.size, file.size), textures: own.map((texture) => texture.path) };
      });
  };

  const readFile = (path: string) => $api<ArrayBuffer>(`${filesUrl()}/content`, { query: { path }, responseType: 'arrayBuffer' });

  const loadModel = async ({ path, textures }: ModelEntry) => {
    const [{ parseDff }, { parseTxd }, dff, ...txds] = await Promise.all([import('~/utils/model/dff'), import('~/utils/model/txd'), readFile(path), ...textures.map(readFile)]);

    return { dff: parseDff(dff), images: new Map(txds.flatMap((txd) => [...parseTxd(txd)])) };
  };

  /** Creates a thumbnail without showing the model, returns nothing if it can't be shown in 3D */
  const captureModel = async () => {
    const [model] = await getModels();
    if (!model || model.size > MAX_AUTO_LOAD_SIZE) return;

    const [{ createModelViewer }, { dff, images }] = await Promise.all([import('~/utils/model/viewer'), loadModel(model)]);
    const viewer = createModelViewer(document.createElement('canvas'));

    try {
      viewer.resize(MODEL_THUMBNAIL.width / 4, MODEL_THUMBNAIL.height / 4);
      viewer.show(dff, images);

      return await viewer.capture(MODEL_THUMBNAIL.width, MODEL_THUMBNAIL.height);
    } finally {
      viewer.dispose();
    }
  };

  return { getModels, loadModel, captureModel };
};
