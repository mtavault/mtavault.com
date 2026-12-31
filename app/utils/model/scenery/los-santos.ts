import { Color, Vector3 } from 'three';
import { createMapObjects, findPoints } from './game-map';
import { createLook } from './looks';
import mapObjects from './los-santos.json';
import { createSignals, type Signal } from './signals';
import type { Scenery } from './types';

/** The middle of the western cross street */
const ORIGIN = { x: 2069.25, y: -1220.875, z: 22.815 };
/** To the middle of the eastern cross street */
const LENGTH = 201.625;

const LAMP_COLOR = new Color(1, 0.6, 0.28);
/** Where the light of each lamp is, stored in the models of the game */
const LAMP_HEADS = { lamppost1: new Vector3(-0.44, 0.05, 3.2), lamppost3: new Vector3(-1.4, 0.22, 3.67) };
/** Lamps in the gardens are too far away to be seen on the street */
const LAMP_DISTANCE = 26;

/** Both signals of a traffic light, one for each direction */
const SIGNALS: Signal[] = [
  { model: 'mtraffic1', back: new Vector3(0, 1, 0), red: new Vector3(-1.42, -0.44, 2.58), green: new Vector3(-0.6, -0.46, 2.59) },
  { model: 'mtraffic1', back: new Vector3(0, -1, 0), red: new Vector3(-6.47, 0.43, 2.59), green: new Vector3(-7.29, 0.45, 2.59) },
];

/** A real street in Jefferson, which starts again in the middle of a crossing */
export function createScenery(): Scenery {
  const objects = createMapObjects(mapObjects, ORIGIN);
  const lamps = Object.entries(LAMP_HEADS)
    .flatMap(([model, head]) => findPoints(objects, model, head))
    .filter(({ x, z }) => Math.abs(x) < LAMP_DISTANCE && z <= 0 && z >= -LENGTH)
    .map((position) => ({ position, color: LAMP_COLOR }));

  return {
    length: LENGTH,
    // In front of a house with a garden, a crossing with traffic lights is close
    start: 130,
    lane: 2.6,
    maxSide: 75,
    objects,
    ground: [],
    lamps,
    glows: [...lamps.map((lamp) => ({ ...lamp, size: 1.1, isAlwaysOn: false })), ...createSignals(objects, SIGNALS)],
    look: createLook({ hasSkyline: true }),
  };
}
