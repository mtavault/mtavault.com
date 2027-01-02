import { Box3, Group, InstancedMesh, Matrix4, Mesh, type Object3D, type Vector3 } from 'three';
import { getVehicleName, gtasaVehicles } from '../game/vehicles';
import { buildModel, disposeModel, getMaterials } from '../model/build';
import { DEFAULT_PAINT, isPaint, setPaint } from '../model/paint';
import { parseModelFile } from '../model/parser';
import type { Selection } from './highlight';
import type { MapLamps } from './lamps';
import { toMatrix } from './places';
import { describeSpawnpoint } from './properties';
import type { LoadFile, PickedObject, SceneSpawn } from './types';
import { createVehicleLamps, type VehicleLamps } from './vehicle-lamps';
import { createVehicleShadows } from './vehicle-shadows';
import { applyVehicleLight } from './vehicle-light';

type Options = {
  loadFile: LoadFile;
  origin: Vector3;
  lamps: MapLamps;
  /** For `VEHICLE_ALPHA` */
  maxAlpha: { value: number };
  /** The view would stop when a vehicle appears otherwise */
  prepare: (object: Object3D) => Promise<void>;
  isWanted: () => boolean;
  onLoad: () => void;
};

/** Meters. The height is the one of the roof above the spawnpoint. */
type VehicleSize = { length: number; width: number; height: number };

/** An Infernus, which most maps use */
const DEFAULT_SIZE: VehicleSize = { length: 4.9, width: 2, height: 0.6 };

/** Shows the vehicle of every spawnpoint */
export function createSpawnpoints(spawns: SceneSpawn[], maxDistance: number) {
  const group = new Group();
  const models: Group[] = [];
  const sizes = new Map<number, VehicleSize>();
  const vehicleLamps: VehicleLamps[] = [];
  let paint = DEFAULT_PAINT;
  let isLit = false;
  const shadows = createVehicleShadows();
  group.add(shadows.group);

  const add = async (model: Group, places: SceneSpawn[], { origin, lamps, maxAlpha, prepare, isWanted }: Options) => {
    const matrices = places.map((place) => getMatrix(place, origin));
    const meshes: InstancedMesh[] = [];
    models.push(model);
    // The places already turn it to the axes of the browser
    model.rotation.x = 0;
    model.updateMatrixWorld(true);

    const { min, max } = new Box3().setFromObject(model);
    sizes.set(places[0]!.vehicle, { length: max.y - min.y, width: max.x - min.x, height: max.z });

    model.traverse((part) => {
      if (!(part instanceof Mesh) || !part.visible) return;

      getMaterials(part).forEach((material) => applyVehicleLight(material, lamps, maxAlpha));
      const mesh = new InstancedMesh(part.geometry, part.material, places.length);
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix.clone().multiply(part.matrixWorld)));
      mesh.userData.spawns = places;
      meshes.push(mesh);
    });

    await prepare(new Group().add(...meshes));
    if (!isWanted()) return;

    setPaint(meshes.flatMap(getMaterials), paint);
    group.add(...meshes);

    const added = createVehicleLamps(model, matrices, maxDistance);
    if (!added) return;

    added.toggle(isLit);
    vehicleLamps.push(added);
    lamps.addBeams(added.beams);
    group.add(added.glows);
  };

  const getMeshes = () => group.children.filter((child) => child instanceof InstancedMesh);

  return {
    group,
    /** Without the shadows, nobody wants to click on them */
    getMeshes,

    hasPaint: () => getMeshes().flatMap(getMaterials).some(isPaint),

    /** Also for vehicles that are still loading */
    setPaint(color: string) {
      paint = color;
      setPaint(getMeshes().flatMap(getMaterials), color);
    },

    hasLamps: () => vehicleLamps.length > 0,

    /** Also for vehicles that are still loading */
    setLamps(isOn: boolean) {
      isLit = isOn;
      vehicleLamps.forEach(({ toggle }) => toggle(isOn));
    },

    /** The distance is the one from the center of a vehicle to the ground, which is the same for all of them in almost every map */
    showShadows(distance: number, origin: Vector3) {
      shadows.show(spawns.filter(({ vehicle }) => sizes.has(vehicle)).map((spawn) => ({ matrix: getMatrix(spawn, origin), distance, ...sizes.get(spawn.vehicle)! })));
    },

    /** The usual one until the vehicle is loaded */
    getSize: (vehicle?: number) => sizes.get(vehicle ?? 0) ?? DEFAULT_SIZE,

    /** All parts of a vehicle */
    getSelection(spawns: SceneSpawn[], index: number): Selection {
      const meshes = getMeshes().filter(({ userData }) => userData.spawns === spawns);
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

            await add(model, places, options);
            if (options.isWanted()) options.onLoad();
          } catch (err) {
            // The map is still worth looking at without it
            console.warn(`Could not show the vehicle ${vehicle}`, err);
          }
        }),
      );
    },

    dispose() {
      getMeshes().forEach((mesh) => mesh.dispose());
      vehicleLamps.forEach((lamps) => lamps.dispose());
      shadows.dispose();
      models.forEach(disposeModel);
    },
  };
}

const getMatrix = ({ position, rotation }: SceneSpawn, origin: Vector3) => toMatrix([...position, ...rotation, 1, 1], 0, origin);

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
