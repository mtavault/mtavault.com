import { Color } from 'three';
import type { TakeBreak } from './breaks';
import { createLandscape } from './landscape';
import { createLook, MOONLIGHT } from './looks';
import { createNoise, fade } from './random';
import type { Scenery } from './types';

const LENGTH = 260;
const SEED = 7;
const LANE_WIDTH = 7;

/** A highway between red rocks, like in Bone County */
export async function createScenery(takeBreak: TakeBreak): Promise<Scenery> {
  const noise = createNoise(SEED, LENGTH);
  /** Flat next to the road, dunes behind it */
  const getHeight = (x: number, along: number) => {
    const side = Math.abs(x);

    return fade(side, 8, 34) * (noise(x, along, 38) * 4.2 + noise(x, along, 13) * 0.9 - 1.6) + fade(side, 60, 170) * 9;
  };
  const getScrub = (x: number, along: number) => fade(Math.abs(x), 9, 16) * fade(noise(x, along, 17) * 0.7 + noise(x, along, 6) * 0.3, 0.45, 0.65);
  const getStones = (x: number, along: number) => fade(Math.abs(x), 14, 24) * fade(noise(x + 500, along, 22), 0.6, 0.78);
  const land = createLandscape({ length: LENGTH, seed: SEED, getHeight, getLight: (x, along) => 0.62 + noise(x, along, 9) * 0.16 });

  land.layer({ textures: 'des_n', texture: 'des_dirt1', tile: 7 });
  land.layer({ textures: 'des_n', texture: 'des_scrub1', tile: 9, strength: getScrub });
  land.layer({ textures: 'des_n', texture: 'des_rocky1', tile: 8, strength: getStones });
  land.layer({ textures: 'des_n', texture: 'des_1line256', tile: 7, from: -LANE_WIDTH, to: LANE_WIDTH, laneWidth: LANE_WIDTH, strength: () => 1 });

  // Landmarks in the distance
  land.put('des_rockgp2_13', 'desert', { x: 92, along: 60, rotation: 0.6, lift: 4, scale: 1, radius: 40 });
  land.put('des_rockgp2_09', 'desert', { x: 74, along: 178, rotation: 2.4, scale: 1.1, radius: 34 });
  land.put('des_rockgp2_05', 'desert', { x: -86, along: 120, rotation: 1.2, scale: 1.3, radius: 40 });
  land.put('des_rockgp2_03', 'desert', { x: -78, along: 236, rotation: 4, scale: 1.2, radius: 34 });
  land.put('des_rockfl1_', 'desert', { x: 128, along: 125, rotation: 0.4, scale: 1.6, radius: 40 });
  land.put('nt_windmill', 'farmstuff', { x: -30, along: 62, rotation: 2.2, lift: 10.6, scale: 0.8, radius: 9 });
  land.put('sm_scrb_column1', 'gtarock_deserts', { x: 25, along: 112, rotation: 1, scale: 1.7, radius: 7 });
  land.put('sm_scrb_column3', 'gtarock_deserts', { x: 32, along: 121, rotation: 3, scale: 1.3, radius: 7 });

  const rocks = { textures: 'gtarock_deserts', shade: 1.3 };
  land.scatter({ ...rocks, model: 'sm_scrub_rock4', count: 7, from: 18, to: 60, scale: [0.6, 1.5], radius: 4 });
  land.scatter({ ...rocks, model: 'sm_scrub_rock5', count: 9, from: 14, to: 60, scale: [0.5, 1.4], radius: 4 });
  land.scatter({ ...rocks, model: 'sm_scrub_rock2', count: 9, from: 11, to: 50, scale: [0.35, 1], radius: 3 });

  const trees = { textures: 'gta_deserttrees', shade: 0.9 };
  land.scatter({ ...trees, model: 'sm_des_josh_lrg1', count: 14, from: 12, to: 70, scale: [0.8, 1.3], radius: 2.4 });
  land.scatter({ ...trees, model: 'sm_des_josh_lrg2', count: 14, from: 13, to: 80, scale: [0.8, 1.4], radius: 2.4 });
  land.scatter({ model: 'sjmcacti1', textures: 'gta_cactus', count: 26, from: 10.5, to: 70, scale: [0.8, 1.7], radius: 1.2, shade: 1 });
  land.scatter({ ...trees, model: 'sm_des_cactiigrp', count: 24, from: 9, to: 45, scale: [0.6, 1.2], radius: 1.5 });
  land.scatter({ ...trees, model: 'sm_des_cactflr', count: 18, from: 9, to: 40, scale: [0.8, 1.4], radius: 0.9 });
  land.scatter({ ...trees, model: 'sm_des_agave2', count: 26, from: 8.6, to: 35, scale: [0.7, 1.4], radius: 0.8 });
  land.scatter({ ...trees, model: 'sm_des_bush1', count: 46, from: 8.4, to: 50, scale: [0.7, 1.4], radius: 1 });
  land.scatter({ model: 'sand_combush02', textures: 'gta_procdesert', count: 30, from: 11, to: 70, scale: [0.4, 0.9], radius: 2.4 });

  land.line({ model: 'telgrphpole02', textures: 'telegraph', x: -11.5, every: 43, offset: 12 });

  return {
    length: LENGTH,
    start: 135,
    lane: 2.7,
    maxSide: 170,
    ...(await land.finish(takeBreak)),
    lamps: [],
    glows: [],
    look: createLook({
      ...MOONLIGHT,
      haze: new Color(0.85, 0.66, 0.46),
      sky: new Color(0.36, 0.56, 0.74),
      zenith: new Color(0.06, 0.2, 0.5),
      daylight: new Color(1.12, 1.03, 0.94),
      hazeStart: 70,
      clouds: 0.25,
      hills: 1.4,
    }),
  };
}
