import { Matrix4 } from 'three';
import { getVehicleName } from '../game/vehicles';
import type { Batch } from './batch';
import { describePickup } from './properties';
import type { PickedObject, SceneModel, ScenePickup } from './types';

/** Milliseconds for one turn, like in the race gamemode of MTA */
const TURN_DURATION = 2000;

const LABELS: Record<string, string> = { nitro: 'Nitro', repair: 'Repair', vehiclechange: 'Vehicle change' };

/** Nitro, repair and vehicle changes. They always turn, unless the visitor doesn't want movement. */
export function createPickups(pickups: ScenePickup[], isAnimated: boolean) {
  const types = new Map<SceneModel, ScenePickup[]>();
  for (const type of new Set(pickups.map((pickup) => pickup.type))) {
    const group = pickups.filter((pickup) => pickup.type === type);
    types.set(createModel(type, group), group);
  }

  const batches: { batch: Batch; starts: Matrix4[] }[] = [];
  const rotation = new Matrix4();

  return {
    /** Loaded together with all other models */
    models: [...types.keys()],

    has: (model: SceneModel) => types.has(model),

    add(added: Batch[]) {
      for (const batch of added) batches.push({ batch, starts: batch.places.map((place) => place.clone()) });
    },

    /** Before the batches are updated */
    turn(time: number) {
      if (!isAnimated) return;

      rotation.makeRotationZ(((time % TURN_DURATION) / TURN_DURATION) * Math.PI * 2);

      for (const { batch, starts } of batches) starts.forEach((start, index) => batch.places[index]!.multiplyMatrices(start, rotation));
    },

    /** The view only has to be drawn all the time while one of them can be seen */
    isTurning: () => isAnimated && batches.some(({ batch }) => batch.meshes.some(({ visible }) => visible)),

    describe(model: SceneModel, index: number): PickedObject {
      const pickup = types.get(model)![index]!;
      const { type, vehicle } = pickup;
      const name = LABELS[type]!;

      return { name, detail: vehicle ? (getVehicleName(vehicle) ?? `id ${vehicle}`) : 'Pickup', ...describePickup(pickup, name) };
    },
  };
}

const createModel = (name: string, pickups: ScenePickup[]): SceneModel => ({
  id: 0,
  name,
  dff: { path: `${name}.dff` },
  txds: [{ path: `${name}.txd` }],
  isDoubleSided: true,
  isAdditive: false,
  hasNoDepth: false,
  hasParts: false,
  places: pickups.flatMap(({ position }) => [...position, 0, 0, 0, 1, 1]),
});
