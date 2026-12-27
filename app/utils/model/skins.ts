import type { TextureImage } from './txd';

export type ModelFile = { path: string; size: number; checksum?: number };

/** A look of the model, most only have one. Its textures can be spread over several files. */
export type ModelSkin = { name: string; textures: string[] };

/** Files count as skins if at least this share of their textures have the same names */
const MIN_SHARED_TEXTURES = 0.5;

export const getFileName = (path: string) =>
  path
    .split('/')
    .at(-1)!
    .replace(/\.\w+$/, '');

const getFolder = (path: string) => path.slice(0, path.lastIndexOf('/') + 1).toLowerCase();
const isSameName = (a: ModelFile, b: ModelFile) => getFileName(a.path).toLowerCase() === getFileName(b.path).toLowerCase();
const isSameFolder = (a: ModelFile, b: ModelFile) => getFolder(a.path) === getFolder(b.path);

/** The other variants or skins are in folders next to the default one */
const isDefault = (path: string, paths: string[]) => paths.every((other) => other === path || (getFolder(other) !== getFolder(path) && getFolder(other).startsWith(getFolder(path))));

/** Textures usually have the same name as their model. If not, they are somewhere next to it. */
export function findSkins(model: ModelFile, models: ModelFile[], textures: ModelFile[]): ModelSkin[] {
  const variants = models.filter((other) => isSameName(other, model));
  const sameName = textures.filter((file) => isSameName(file, model));
  const usable = variants.length > 1 ? findVariantTextures(model, variants, sameName) : sameName;
  const paths = usable.map((file) => file.path);
  const getRank = (file: ModelFile) => [isSameFolder(file, model), isDefault(file.path, paths), true].indexOf(true);
  usable.sort((a, b) => getRank(a) - getRank(b) || comparePaths(a, b));
  if (usable.length) return toSkins(usable.map((file) => file.path));

  const sameFolder = textures.filter((file) => isSameFolder(file, model));
  // The skins of another variant are not made for this one, but without any textures it would look unfinished
  const borrowed = sameName.toSorted(comparePaths).slice(0, 1);
  const files = [sameFolder, borrowed].find((group) => group.length) ?? textures;

  return [{ name: '', textures: files.toSorted(comparePaths).map((file) => file.path) }];
}

/** Variants of a model have the same name in different folders. Without own textures, they use the ones that belong to none of the others. */
function findVariantTextures(model: ModelFile, variants: ModelFile[], textures: ModelFile[]) {
  const folder = getFolder(model.path);
  const folders = variants.map((variant) => getFolder(variant.path)).sort((a, b) => b.length - a.length);
  const getOwner = (file: ModelFile) => folders.find((owner) => getFolder(file.path).startsWith(owner));

  const own = textures.filter((file) => getOwner(file) === folder);
  if (own.length) return own;

  return textures.filter((file) => folder.startsWith(getOwner(file) ?? ''));
}

/** The first one is shown at the start, so the default variant comes before the others */
export function sortModels(models: ModelFile[]) {
  const getGroup = (model: ModelFile) => models.filter((other) => isSameName(other, model));
  const getPosition = (model: ModelFile) => models.indexOf(getGroup(model)[0]!);
  const isOther = (model: ModelFile) =>
    !isDefault(
      model.path,
      getGroup(model).map((file) => file.path),
    );

  return models.toSorted((a, b) => getPosition(a) - getPosition(b) || Number(isOther(a)) - Number(isOther(b)));
}

/** Variants are named after their folder, as their files all have the same name */
export function getModelLabels(models: ModelFile[]) {
  const isOnlyVariants = areVariants(models);

  return models.map((model) => {
    const name = getFileName(model.path);
    const variants = models.filter((other) => isSameName(other, model));
    if (variants.length === 1) return name;

    const variantName = getUniqueNames(variants.map((variant) => variant.path))[variants.indexOf(model)]!;

    return isOnlyVariants ? variantName : `${name} (${variantName})`;
  });
}

export const areVariants = (models: ModelFile[]) => models.length > 1 && models.every((model) => isSameName(model, models[0]!));

/** Every file becomes a skin of its own */
export function toSkins(paths: string[]): ModelSkin[] {
  const names = getUniqueNames(paths);

  return paths.map((path, index) => ({ name: names[index]!, textures: [path] }));
}

/** Skins replace the same textures, while files that belong together have different ones */
export function areSkins(files: Map<string, TextureImage>[]) {
  const [first, ...others] = files;
  if (!first || !others.length) return false;

  return others.every((other) => {
    const shared = [...other.keys()].filter((name) => first.has(name)).length;

    return shared > 0 && shared >= Math.min(first.size, other.size) * MIN_SHARED_TEXTURES;
  });
}

/** Skins and variants often are in a folder each, with the same file name in all of them */
function getUniqueNames(paths: string[]) {
  const fileNames = paths.map(getFileName);
  const folderNames = paths.map((path) => (isDefault(path, paths) ? 'Default' : path.split('/').at(-2)!));
  const isUnique = (names: string[]) => new Set(names).size === names.length;

  return [fileNames, folderNames].find(isUnique) ?? paths.map((path) => path.replace(/\.\w+$/, ''));
}

const comparePaths = (a: ModelFile, b: ModelFile) => a.path.localeCompare(b.path, 'en', { numeric: true });
