import { Color } from 'three';
import type { TakeBreak } from './breaks';
import { createLandscape } from './landscape';
import { createLook, MOONLIGHT } from './looks';
import { createNoise, fade } from './random';
import type { Scenery } from './types';

const LENGTH = 240;
const SEED = 33;
const LANE_WIDTH = 5.6;

/** Below the road */
const SEA_LEVEL = -2.6;
/** Where the sea starts, compared to the middle of the road */
const SHORE = 31;

/** A road next to the beach, hills on the other side */
export async function createScenery(takeBreak: TakeBreak): Promise<Scenery> {
  const noise = createNoise(SEED, LENGTH);
  const getShore = (along: number) => SHORE + (noise(0, along, 60) - 0.5) * 12;
  const getHeight = (x: number, along: number) => {
    const details = fade(Math.abs(x), 7, 14) * (noise(x, along, 9) - 0.4) * 0.55;
    if (x < 0) return details + fade(-x, 10, 60) * (5 + noise(x, along, 32) * 7) + fade(-x, 50, 150) * 16;

    // Falls slowly to the sea and continues below it
    return details + fade(x, 9, getShore(along) + 6) * SEA_LEVEL * 1.35;
  };
  const getGrass = (x: number, along: number) => (x < 0 ? fade(-x, 8, 15 + noise(x, along, 12) * 8) : 0);
  const getDunes = (x: number, along: number) => (x > 0 ? fade(x, 8, 10) * (1 - fade(x, 12, 17)) * fade(noise(x, along, 9), 0.4, 0.6) : 0);
  const getWetSand = (x: number, along: number) => (x > 0 ? fade(x, getShore(along) - 7, getShore(along) - 3) : 0);
  const land = createLandscape({ length: LENGTH, seed: SEED, getHeight, getLight: (x, along) => 0.72 + noise(x, along, 8) * 0.14 });

  land.layer({ textures: 'beach_sfs', texture: 'ws_drysand', tile: 8 });
  land.layer({ textures: 'beach_sfs', texture: 'grass_128hv', tile: 5, strength: (x, along) => Math.max(getGrass(x, along), getDunes(x, along)) });
  land.layer({ textures: 'beach_sfs', texture: 'ws_wetsand', tile: 8, from: 0, strength: getWetSand });
  land.layer({
    textures: 'des_nbridge',
    texture: 'tar_1line256hv',
    tile: 7,
    from: -LANE_WIDTH,
    to: LANE_WIDTH,
    laneWidth: LANE_WIDTH,
    strength: (x) => 1 - fade(Math.abs(x), LANE_WIDTH - 0.5, LANE_WIDTH),
  });
  land.layer({
    textures: 'ballyswater',
    texture: 'waterclear256',
    tile: 9,
    from: 24,
    to: 170,
    height: SEA_LEVEL,
    isWater: true,
    strength: (x, along) => 1 - fade(x, getShore(along), getShore(along) + 14),
  });

  land.put('sanmonbhut1_law2', 'beachhut', { x: 22, along: 62, rotation: 1.2, lift: 2.2, radius: 6 });
  land.scatter({ model: 'searock03', textures: 'underwater', count: 5, from: 92, to: 116, side: 'right', scale: [0.4, 0.8], radius: 6 });
  land.scatter({ model: 'searock01', textures: 'underwater', count: 12, from: 33, to: 56, side: 'right', scale: [0.12, 0.4], radius: 7 });
  land.scatter({ model: 'searock01', textures: 'underwater', count: 9, from: 16, to: 60, side: 'left', scale: [0.12, 0.35], radius: 7, shade: 1.2 });

  const palms = { textures: 'gta_tree_palm', shade: 0.45 };
  land.scatter({ ...palms, model: 'veg_palm04', count: 15, from: 9, to: 14, side: 'right', scale: [0.28, 0.42], radius: 11 });
  land.scatter({ ...palms, model: 'veg_palm02', count: 26, from: 10, to: 60, side: 'left', scale: [0.35, 0.55], radius: 10 });
  land.scatter({ ...palms, model: 'vgs_palm01', count: 16, from: 11, to: 60, side: 'left', scale: [0.35, 0.5], radius: 9, lift: 15.4 });

  land.scatter({ model: 'od_pat_hut', textures: 'od_beachstuff', count: 7, from: 16, to: 23, side: 'right', scale: [1, 1], radius: 3.6, lift: 1.65 });
  land.scatter({ model: 'lounge_towel_up', textures: 'od_beachstuff', count: 14, from: 14, to: 23, side: 'right', scale: [1, 1], radius: 1.4, lift: 0.3 });
  land.scatter({ model: 'beachtowel04', textures: 'od_beachstuff', count: 8, from: 14, to: 23, side: 'right', scale: [1, 1], radius: 1.3, lift: 0.06 });

  land.scatter({ model: 'new_bushsm', textures: 'gta_proc_bush', count: 34, from: 10, to: 70, side: 'left', scale: [0.4, 1.1], radius: 2.2, lift: 1, shade: 0.8 });
  land.scatter({ model: 'sm_bush_small_1', textures: 'badlands', count: 40, from: 8, to: 14, scale: [0.4, 0.9], radius: 1.2 });

  return {
    length: LENGTH,
    start: 100,
    lane: 2.8,
    maxSide: 170,
    ...(await land.finish(takeBreak)),
    lamps: [],
    glows: [],
    look: createLook({
      ...MOONLIGHT,
      haze: new Color(0.68, 0.76, 0.82),
      sky: new Color(0.3, 0.55, 0.8),
      zenith: new Color(0.05, 0.2, 0.55),
      daylight: new Color(1.2, 1.1, 0.95),
      dayLift: 0.3,
      sunlight: new Color('#fff2dc'),
      hazeStart: 75,
      clouds: 0.7,
      hills: 0.5,
    }),
  };
}
