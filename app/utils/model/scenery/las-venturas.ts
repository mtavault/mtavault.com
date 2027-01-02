import { Color, Vector3 } from 'three';
import { createMapObjects, findPoints } from './game-map';
import mapObjects from './las-venturas.json';
import { createLook } from './looks';
import { createSignals, type Signal } from './signals';
import type { Glow, Lamp, Scenery, SceneryObject } from './types';

/** The middle of The Strip, which crosses the street */
const ORIGIN = { x: 2137.5, y: 2143, z: 9.67 };
/** To the middle of the next cross street */
const LENGTH = 212.75;

/** Rows of lights along the street */
const LAMPS = [
  // The neon signs above both sidewalks shine on the road
  { x: -11, y: 7, from: 34, to: 184, every: 30, color: new Color(1.3, 0.35, 1.15) },
  { x: 12, y: 6, from: 34, to: 94, every: 30, color: new Color(1.1, 0.38, 0.6) },
  { x: 12, y: 6, from: 124, to: 184, every: 30, color: new Color(0.5, 0.75, 0.8) },
  // Below the roofs of the casinos, stored in the models of the game
  { x: -18, y: 1.5, from: 57.9, to: 183.7, every: 25.16, color: new Color(0.8, 0.45, 0.8) },
  { x: 15.4, y: 1.5, from: 98, to: 183.8, every: 21.45, color: new Color(0.6, 0.68, 0.74) },
];

/** Lights of the game that can be seen themselves */
const BULBS = [
  // Low posts next to the road
  { model: 'bollardlight', color: new Color(1, 0.95, 0.85), size: 1.2, points: [new Vector3(-0.01, -0.05, 0.33)] },
  { model: 'vegaslampost2', color: new Color(0.78, 0.86, 0.88), size: 2, points: [new Vector3(7.4, 0, 11.11), new Vector3(-7.38, 0, 11.11)] },
];

const back = new Vector3(0, 1, 0);
const SIGNALS: Signal[] = [
  { model: 'cj_traffic_light4', back, red: new Vector3(-3.24, -0.05, 5.62), green: new Vector3(-3.24, -0.05, 5.1) },
  { model: 'cj_traffic_light4', back, red: new Vector3(0.03, -0.16, 3), green: new Vector3(0.03, -0.16, 2.48) },
  { model: 'vgsstriptlights1', back, red: new Vector3(-1.54, -0.44, 3.01), green: new Vector3(-1.49, -0.44, 2.05) },
  { model: 'vgsstriptlights1', back, red: new Vector3(-9.42, -0.43, 3.03), green: new Vector3(-9.4, -0.44, 2.05) },
];

/** Old Venturas Strip between two casinos */
export function createScenery(): Scenery {
  const objects = createMapObjects(mapObjects, ORIGIN);

  return {
    length: LENGTH,
    start: 34,
    lane: 6.2,
    maxSide: 60,
    objects,
    ground: [],
    stretchedRoads: ['vegasroad1_256'],
    lamps: LAMPS.flatMap(createRow),
    glows: [...createBulbs(objects), ...createSignals(objects, SIGNALS)],
    look: createLook({
      haze: new Color(0.8, 0.68, 0.5),
      nightGlow: new Color(0.09, 0.035, 0.06),
      nightHaze: new Color(0.02, 0.01, 0.018),
      daylight: new Color(1.3, 1.24, 1.15),
      dayLift: 0.34,
      neon: 2.2,
      hasSkyline: true,
    }),
  };
}

function createRow({ x, y, from, to, every, color }: (typeof LAMPS)[number]): Lamp[] {
  const count = Math.round((to - from) / every) + 1;

  return Array.from({ length: count }, (_, index) => ({ position: new Vector3(x, y, -(from + index * every)), color }));
}

const createBulbs = (objects: SceneryObject[]): Glow[] =>
  BULBS.flatMap(({ model, color, size, points }) => points.flatMap((point) => findPoints(objects, model, point)).map((position) => ({ position, color, size, isAlwaysOn: false })));
