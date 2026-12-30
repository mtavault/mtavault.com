import { objectNames } from './object-names';
import { gtasaVehicles } from './vehicles';

/** Name of a vehicle or an object. Loads the names of all objects, use `useModelNames` if the ids are known before. */
export const getModelName = (id: number): string | undefined => gtasaVehicles[id as keyof typeof gtasaVehicles]?.name ?? objectNames[id];

/** Without the folder and the extension, like `findModelIds` needs it */
const getFileName = (path: string) =>
  path
    .slice(path.lastIndexOf('/') + 1)
    .replace(/\.\w+$/, '')
    .toLowerCase();

/** Files are usually named after the model they replace, or its id. Other files are left out. */
function findModelIds(fileNames: string[]) {
  const vehicles = new Map(Object.entries(gtasaVehicles).map(([id, { model }]) => [model.toLowerCase(), Number(id)]));
  const objects = new Map(Object.entries(objectNames).map(([id, name]) => [name.toLowerCase(), Number(id)]));

  const ids = new Map<string, number>();

  for (const name of fileNames) {
    const id = vehicles.get(name) ?? objects.get(name) ?? (getModelName(Number(name)) && Number(name));
    if (id) ids.set(name, id);
  }

  return ids;
}

/** The ids to start with. Files with another name get the first one that was found. */
export function suggestModelIds(paths: string[], fileNames: string[]) {
  const ids = findModelIds(fileNames);
  const [first] = ids.values();

  return paths.map((path) => ({ path, objectId: ids.get(getFileName(path)) ?? first }));
}
