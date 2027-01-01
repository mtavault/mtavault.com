import { getVehicleName } from '../game/vehicles';
import { PLACE_SIZE } from './places';
import type { Position, Property, SceneModel, ScenePickup, SceneSpawn, ScriptMarker } from './types';

/** 1 in the game */
const KMH = 180;

export const toKmh = (velocity: Position) => Math.round(Math.hypot(...velocity) * KMH);

/** Like "7% slower", compared to the speed before */
export function describeFactor(factor: number) {
  if (factor < 0) return 'Reversed';

  const change = Math.round(Math.abs(factor - 1) * 100);
  if (!change) return 'Almost unchanged';

  return `${change}% ${factor > 1 ? 'faster' : 'slower'}`;
}

/** Everything in the files of maps has three decimals */
const round = (value: number) => Number(value.toFixed(3));

const formatPosition = (position: Position) => position.map(round).join(', ');

const getPosition = (position: Position, label = 'Position'): Property => ({ label, value: formatPosition(position), canCopy: true });

const getRotation = (rotation: Position): Property => ({ label: 'Rotation', value: formatPosition(rotation), canCopy: true });

const getVehicle = (vehicle: number): Property => ({ label: 'Vehicle', value: [getVehicleName(vehicle), `id ${vehicle}`].filter(Boolean).join(' · ') });

/** `models` are all of the map, as the same object can be in more than one of them */
export function describeObject(model: SceneModel, index: number, models: SceneModel[]) {
  const [x, y, z, rx, ry, rz, scale, opacity] = model.places.slice(index * PLACE_SIZE, (index + 1) * PLACE_SIZE) as [number, number, number, number, number, number, number, number];
  const position: Position = [x, y, z];
  const rotation: Position = [rx, ry, rz];
  const uses = models.filter(({ id }) => id === model.id).reduce((sum, { places }) => sum + places.length / PLACE_SIZE, 0);
  const files = [model.dff, ...model.txds].filter(({ checksum }) => checksum !== undefined);

  const properties: Property[] = [
    { label: 'Model', value: `${model.name} · id ${model.id}` },
    getPosition(position),
    getRotation(rotation),
    { label: 'Scale', value: `${round(scale)}` },
    { label: 'Opacity', value: `${Math.round(opacity * 100)}%` },
    { label: 'Double-sided', value: model.isDoubleSided ? 'Yes' : 'No' },
    { label: 'Used in this map', value: uses === 1 ? 'Once' : `${uses.toLocaleString('en')} times` },
  ];
  if (model.isFromScript) properties.push({ label: 'Created by', value: 'Script' });
  if (files.length) properties.push({ label: 'Custom files', value: files.map(({ path }) => path).join('\n') });

  const mapLine = toMapLine('object', {
    model: model.id,
    alpha: Math.round(opacity * 255),
    scale: round(scale),
    doublesided: model.isDoubleSided,
    ...toAttributes(position, rotation),
  });

  return { properties, mapLine };
}

export function describePickup({ type, position, vehicle }: ScenePickup, label: string) {
  const properties: Property[] = [{ label: 'Type', value: label }, getPosition(position)];
  if (vehicle) properties.push(getVehicle(vehicle));

  return { properties, mapLine: toMapLine('racepickup', { type, ...(vehicle && { vehicle }), ...toAttributes(position) }) };
}

export function describeSpawnpoint({ position, rotation, vehicle, count }: SceneSpawn) {
  const properties: Property[] = [getVehicle(vehicle), getPosition(position), getRotation(rotation)];
  if (count > 1) properties.push({ label: 'Spawnpoints here', value: `${count}` });

  return { properties, mapLine: toMapLine('spawnpoint', { vehicle, ...toAttributes(position, rotation) }) };
}

const getVelocity = (velocity?: Position): Property[] =>
  velocity
    ? [
        { label: 'Speed', value: `${toKmh(velocity)} km/h` },
        { label: 'Velocity', value: formatPosition(velocity), canCopy: true },
      ]
    : [];

export function getMarkerProperties({ position, size, teleport, boost, gameSpeed, look }: ScriptMarker): Property[] {
  const properties = [getPosition(position), { label: 'Size', value: `${round(size)}` }, ...getVelocity(boost?.velocity)];

  if (boost?.factor) properties.push({ label: 'Speed', value: describeFactor(boost.factor) });
  if (gameSpeed !== undefined) properties.push({ label: 'Game speed', value: `${round(gameSpeed)}×` });
  if (teleport) properties.push(getPosition(teleport.position, 'Destination'));
  if (look)
    properties.push(
      { label: 'Time', value: formatHour(look.hour) },
      { label: 'View distance', value: `${Math.round(look.farClip)} m` },
      { label: 'Fog starts at', value: `${Math.round(look.fogStart)} m` },
    );

  return properties;
}

export function getExitProperties({ position, teleport }: ScriptMarker): Property[] {
  if (!teleport) return [];

  return [getPosition(teleport.position), getRotation(teleport.rotation), ...getVelocity(teleport.velocity), getPosition(position, 'Start')];
}

/** The minutes are behind the decimal point */
function formatHour(hour: number) {
  const minutes = Math.round(hour * 60) % (24 * 60);

  return [Math.floor(minutes / 60), minutes % 60].map((value) => `${value}`.padStart(2, '0')).join(':');
}

const toAttributes = ([posX, posY, posZ]: Position, rotation?: Position) => ({
  posX: round(posX),
  posY: round(posY),
  posZ: round(posZ),
  ...(rotation && { rotX: round(rotation[0]), rotY: round(rotation[1]), rotZ: round(rotation[2]) }),
});

/** Can be added to the .map file of another map */
const toMapLine = (tag: string, attributes: Record<string, string | number | boolean>) =>
  `<${tag} ${Object.entries(attributes)
    .map(([name, value]) => `${name}="${value}"`)
    .join(' ')}></${tag}>`;
