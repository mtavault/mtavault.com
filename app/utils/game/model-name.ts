import { objectNames } from './object-names';
import { gtasaVehicles } from './vehicles';

/** Name of a vehicle or an object. Loads the names of all objects, use `useModelNames` if the ids are known before. */
export const getModelName = (id: number): string | undefined => gtasaVehicles[id as keyof typeof gtasaVehicles]?.name ?? objectNames[id];

/** Files are usually named after the model they replace, or its id */
export function findModelId(fileNames: string[]) {
  const vehicles = new Map(Object.entries(gtasaVehicles).map(([id, { model }]) => [model.toLowerCase(), Number(id)]));
  const objects = new Map(Object.entries(objectNames).map(([id, name]) => [name.toLowerCase(), Number(id)]));

  for (const name of fileNames) {
    const id = vehicles.get(name) ?? objects.get(name) ?? (getModelName(Number(name)) && Number(name));
    if (id) return id;
  }
}
