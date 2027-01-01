import { Box3, Group, InstancedMesh, Matrix4, Mesh, type Vector3 } from 'three';
import { getVehicleName, gtasaVehicles } from '../game/vehicles';
import { buildModel, disposeModel, getMaterials } from '../model/build';
import { parseModelFile } from '../model/parser';
import type { Selection } from './highlight';
import type { MapLamps } from './lamps';
import { toMatrix } from './places';
import { describeSpawnpoint } from './properties';
import type { LoadFile, PickedObject, SceneSpawn } from './types';
import { applyVehicleLight } from './vehicle-light';

type Options = { loadFile: LoadFile; origin: Vector3; lamps: MapLamps; isWanted: () => boolean; onLoad: () => void };

/** Meters. The height is the one of the roof above the spawnpoint. */
type VehicleSize = { length: number; height: number };

/** An Infernus, which most maps use */
const DEFAULT_SIZE: VehicleSize = { length: 4.9, height: 0.6 };

/** Shows the vehicle of every spawnpoint */
export function createSpawnpoints(spawns: SceneSpawn[]) {
  const group = new Group();
  const models: Group[] = [];
  const sizes = new Map<number, VehicleSize>();

  const add = (model: Group, places: SceneSpawn[], { origin, lamps }: Options) => {
    const matrices = places.map(({ position, rotation }) => toMatrix([...position, ...rotation, 1, 1], 0, origin));
    models.push(model);
    // The places already turn it to the axes of the browser
    model.rotation.x = 0;
    model.updateMatrixWorld(true);

    const { min, max } = new Box3().setFromObject(model);
    sizes.set(places[0]!.vehicle, { length: max.y - min.y, height: max.z });

    model.traverse((part) => {
      if (!(part instanceof Mesh) || !part.visible) return;

      getMaterials(part).forEach((material) => applyVehicleLight(material, lamps));
      const mesh = new InstancedMesh(part.geometry, part.material, places.length);
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix.clone().multiply(part.matrixWorld)));
      mesh.userData.spawns = places;
      group.add(mesh);
    });
  };

  return {
    group,

    /** The usual one until the vehicle is loaded */
    getSize: (vehicle?: number) => sizes.get(vehicle ?? 0) ?? DEFAULT_SIZE,

    /** All parts of a vehicle */
    getSelection(spawns: SceneSpawn[], index: number): Selection {
      const meshes = (group.children as InstancedMesh[]).filter(({ userData }) => userData.spawns === spawns);
      const place = new Matrix4();

      return {
        meshes,
        getPlace: (mesh) => {
          mesh.getMatrixAt(index, place);

          return place;
        },
      };
    },

    async load(options: Options) {
      const vehicles = [...new Set(spawns.map(({ vehicle }) => vehicle))];

      await Promise.all(
        vehicles.map(async (vehicle) => {
          const places = spawns.filter((spawn) => spawn.vehicle === vehicle);

          try {
            const model = await loadVehicle(places[0]!, options.loadFile);
            if (!options.isWanted()) return disposeModel(model);

            add(model, places, options);
            options.onLoad();
          } catch (err) {
            // The map is still worth looking at without it
            console.warn(`Could not show the vehicle ${vehicle}`, err);
          }
        }),
      );
    },

    dispose() {
      for (const mesh of group.children) (mesh as InstancedMesh).dispose();
      models.forEach(disposeModel);
    },
  };
}

export const describeSpawn = (spawn: SceneSpawn): PickedObject => ({
  name: spawn.count > 1 ? `${spawn.count} spawnpoints` : 'Spawnpoint',
  detail: getVehicleName(spawn.vehicle) ?? `id ${spawn.vehicle}`,
  ...describeSpawnpoint(spawn),
});

async function loadVehicle({ vehicle, dff, txd }: SceneSpawn, loadFile: LoadFile) {
  // One vehicle has two models, like "bloodra / bloodrb"
  const [name] = gtasaVehicles[vehicle as keyof typeof gtasaVehicles]?.model.toLowerCase().split(' / ') ?? [];
  if (!name) throw new Error('This vehicle does not exist');

  const [model, images, customImages] = await Promise.all([
    loadFile(dff ?? { path: `${name}.dff` }).then((file) => parseModelFile('dff', file)),
    loadFile({ path: `${name}.txd` }).then((file) => parseModelFile('txd', file)),
    txd && loadFile(txd).then((file) => parseModelFile('txd', file)),
  ]);

  return buildModel(model, new Map([...images, ...(customImages ?? [])]), true);
}
