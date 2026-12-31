import { Color } from 'three';
import type { TakeBreak } from './breaks';
import { createLandscape } from './landscape';
import { createLook, MOONLIGHT } from './looks';
import { createNoise, fade } from './random';
import type { Scenery } from './types';

const LENGTH = 220;
const SEED = 21;
/** Half of the dirt track with its overgrown edges */
const TRACK_WIDTH = 4.4;

/** A dirt track below old firs, like in the Back o Beyond */
export async function createScenery(takeBreak: TakeBreak): Promise<Scenery> {
  const noise = createNoise(SEED, LENGTH);
  /** The track is in a small valley */
  const getHeight = (x: number, along: number) => {
    const side = Math.abs(x);

    return fade(side, 5, 22) * (noise(x, along, 24) * 3.4 + noise(x, along, 8) * 0.7 - 0.7) + fade(side, 16, 90) * 14;
  };
  const getGrass = (x: number, along: number) => fade(noise(x, along, 14) * 0.65 + noise(x, along, 5) * 0.35, 0.42, 0.62);
  const getStones = (x: number, along: number) => fade(Math.abs(x), 8, 14) * fade(noise(x + 300, along, 18), 0.62, 0.8);
  const land = createLandscape({ length: LENGTH, seed: SEED, getHeight, getLight: (x, along) => 0.5 + noise(x, along, 7) * 0.2 });

  land.layer({ textures: 'ce_ground01', texture: 'forestfloor256', tile: 6 });
  land.layer({ textures: 'ce_ground01', texture: 'desgreengrass', tile: 7, strength: getGrass });
  land.layer({ textures: 'ce_ground01', texture: 'sw_stones', tile: 6, strength: getStones });
  land.layer({
    textures: 'ce_ground01',
    texture: 'dirttracksforest',
    tile: 9,
    from: -TRACK_WIDTH,
    to: TRACK_WIDTH,
    isAlong: true,
    // Without a visible edge
    strength: (x) => 1 - fade(Math.abs(x), 3, TRACK_WIDTH),
  });

  land.put('logcabinn', 'logcabincs_t', { x: 27, along: 146, rotation: -1.25, lift: 2, radius: 13 });

  const firs = { textures: 'gta_tree_pine', shade: 0.9 };
  land.scatter({ ...firs, model: 'sm_redwood_', count: 16, from: 11, to: 60, scale: [0.35, 0.6], radius: 8 });
  land.scatter({ ...firs, model: 'sm_fir_tallgroup', count: 26, from: 17, to: 75, scale: [0.35, 0.55], radius: 11 });
  land.scatter({ ...firs, model: 'sm_fir_tall', count: 34, from: 9.5, to: 70, scale: [0.3, 0.55], radius: 7 });
  land.scatter({ textures: 'gta_tree_oldpine', model: 'pinetree04', count: 70, from: 8, to: 80, scale: [0.3, 1], radius: 3.4, shade: 1 });
  land.scatter({ ...firs, model: 'sm_firtallded', count: 5, from: 12, to: 45, scale: [0.3, 0.45], radius: 5, shade: 0 });
  land.scatter({ ...firs, model: 'sm_fir_scabg', count: 30, from: 8, to: 50, scale: [0.25, 0.7], radius: 5 });

  land.scatter({ model: 'searock03', textures: 'underwater', count: 9, from: 8, to: 40, scale: [0.08, 0.22], radius: 13, shade: 1 });
  land.scatter({ model: 'searock01', textures: 'underwater', count: 12, from: 7, to: 40, scale: [0.08, 0.25], radius: 6, shade: 1.2 });

  land.scatter({ model: 'new_bushsm', textures: 'gta_proc_bush', count: 46, from: 6.5, to: 45, scale: [0.35, 0.9], radius: 2.2, lift: 1, shade: 0.8 });
  land.scatter({ model: 'genveg_tallgrass07', textures: 'veg_fuzzyplant', count: 60, from: 5.4, to: 30, scale: [0.12, 0.28], radius: 4, lift: 1.4 });
  land.scatter({ model: 'sm_bush_small_1', textures: 'badlands', count: 60, from: 5.2, to: 26, scale: [0.35, 0.8], radius: 1.6 });

  land.line({ model: 'cxreffencesld', textures: 'country_breakable', x: -6.4, every: 11.58, lift: 0.9, rotation: Math.PI / 2 });

  return {
    length: LENGTH,
    start: 128,
    lane: 0,
    maxSide: 110,
    ...(await land.finish(takeBreak)),
    lamps: [],
    glows: [],
    look: createLook({
      ...MOONLIGHT,
      haze: new Color(0.5, 0.58, 0.5),
      sky: new Color(0.5, 0.62, 0.66),
      zenith: new Color(0.2, 0.36, 0.52),
      daylight: new Color(1.12, 1.1, 0.95),
      dayLift: 0.32,
      sunlight: new Color('#fff0d0'),
      dayLight: { sky: 0.4, sun: 1.8, fill: 0, reflections: 1.15 },
      shadow: 0.4,
      hazeStart: 22,
      clouds: 0.8,
      hills: 1.8,
    }),
  };
}
