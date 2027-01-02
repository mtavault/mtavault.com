import type { Color, Matrix4, Vector3 } from 'three';

/**
 * Everything is in meters: X is right, Y is up and -Z is the driving direction, starting in the middle of the road.
 * Every scenery repeats after its length, so a vehicle can drive forever.
 */
export type Scenery = {
  length: number;
  /** Where the vehicle is at first */
  start: number;
  /** From the middle of the road to the lane of the vehicle */
  lane: number;
  /** Nothing further to the side is visible */
  maxSide: number;
  objects: SceneryObject[];
  ground: GroundLayer[];
  /** Textures of roads that the game stretches so much that a vehicle would look like a small model on them */
  stretchedRoads?: string[];
  lamps: Lamp[];
  glows: Glow[];
  look: Look;
};

export type SceneryObject = {
  /** Files of the game */
  model: string;
  textures: string;
  /** From the axes of the game to the scenery */
  places: Matrix4[];
  /** Signs have another model for the night */
  shownAt?: 'day' | 'night';
};

/** A surface with a texture of the game, later layers are drawn on top of the earlier ones */
export type GroundLayer = {
  textures: string;
  texture: string;
  positions: number[];
  uvs: number[];
  /** From 0 (black) to 1 */
  light: number[];
  /** From 0 (invisible) to 1. For water, how close the beach is. */
  strength?: number[];
  isWater?: boolean;
};

/** Shines on the ground and on the vehicle at night */
export type Lamp = { position: Vector3; color: Color };

export type Glow = { position: Vector3; color: Color; size: number; /** Lamps are off during the day */ isAlwaysOn: boolean };

/** How bright the light on the vehicle is. The reflections are light from the surroundings, it needs little else. */
export type VehicleLight = { sky: number; sun: number; fill: number; reflections: number };

/** How the light and the sky look like */
export type Look = {
  /** Everything far away disappears in this color */
  haze: Color;
  /** Between the horizon and the zenith */
  sky: Color;
  zenith: Color;
  /** Tint of the baked light */
  daylight: Color;
  /** Added to the baked light, which is very dark in some models */
  dayLift: number;
  /** Color of the sun on the vehicle */
  sunlight: Color;
  /** Color of the moon or the city on the vehicle */
  moonlight: Color;
  dayLight: VehicleLight;
  nightLight: VehicleLight;
  /** From 0 to 1, below trees or clouds it is weaker than in the sun */
  shadow: number;
  nightHaze: Color;
  /** Lights of a city on the horizon */
  nightGlow: Color;
  nightLift: Color;
  /** How bright signs shine at night */
  neon: number;
  /** Distance at which the haze starts */
  hazeStart: number;
  /** From 0 to 1 */
  clouds: number;
  /** Height of the hills on the horizon, from 0 to 1 */
  hills: number;
  hasSkyline: boolean;
};
