type Color = [number, number, number];
type Position = [number, number, number];

/** Without a checksum, it is a file of the game */
export type SceneFile = { path: string; checksum?: number };

export type SceneModel = {
  id: number;
  name: string;
  dff: SceneFile;
  /** Later ones replace the textures of the ones before */
  txds: SceneFile[];
  isDoubleSided: boolean;
  isAdditive: boolean;
  hasNoDepth: boolean;
  hasParts: boolean;
  /** Position, rotation, scale and opacity of every object */
  places: number[];
};

/** `count` is how many spawnpoints are at this place. The files are missing if the map doesn't change the vehicle. */
export type SceneSpawn = { position: Position; rotation: Position; vehicle: number; count: number; dff?: SceneFile; txd?: SceneFile };

/** Only a vehicle change has a vehicle */
export type ScenePickup = { type: string; position: Position; vehicle?: number };

export type SceneMarker = { type: string; position: Position; color: string; size: number };

/** Colors from 0 to 255 and distances in meters */
export type SceneLook = { hour: number; ambient: Color; skyTop: Color; skyBottom: Color; water: Color; farClip: number; fogStart: number };

/** What the API reads from the files of a map */
export type MapScene = {
  look: SceneLook;
  spawns: SceneSpawn[];
  models: SceneModel[];
  markers: SceneMarker[];
  pickups: ScenePickup[];
  /** Everything that has to be loaded, in bytes */
  size: number;
  /** Custom files that are used by a script, but it is not clear for which object */
  unknownFiles: number;
};

export type LoadFile = (file: SceneFile) => Promise<ArrayBuffer>;

/** What a visitor has clicked on. Only objects have a page, which needs the id. */
export type PickedObject = { id?: number; name: string; detail: string };
