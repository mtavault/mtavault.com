type Color = [number, number, number];
export type Position = [number, number, number];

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
  /** Found in the text of a script. Running it can find out more, and replaces these. */
  isFromScript?: boolean;
  /** Position, rotation, scale and opacity of every object */
  places: number[];
};

/** `count` is how many spawnpoints are at this place. The files are missing if the map doesn't change the vehicle. */
export type SceneSpawn = { position: Position; rotation: Position; vehicle: number; count: number; dff?: SceneFile; txd?: SceneFile };

/** Only a vehicle change has a vehicle */
export type ScenePickup = { type: string; position: Position; vehicle?: number };

/** Scripts find the markers of the map by their name */
export type SceneMarker = { type: string; position: Position; color: string; size: number; name?: string; isFromScript?: boolean };

/** Without its comments */
export type SceneScript = { code: string; type: 'client' | 'server' | 'shared' };

/** Colors from 0 to 255 and distances in meters */
export type SceneLook = { hour: number; ambient: Color; skyTop: Color; skyBottom: Color; water: Color; farClip: number; fogStart: number };

/** A place where a script does something with the player */
export type ScriptMarker = {
  position: Position;
  size: number;
  /** The velocity is the one after the teleport */
  teleport?: { position: Position; rotation: Position; velocity?: Position };
  /** Either a new velocity, or how many times faster the car gets */
  boost?: { velocity?: Position; factor?: number };
  /** Slow motion is below 1 */
  gameSpeed?: number;
  /** What the map looks like afterwards */
  look?: SceneLook;
};

/** What the API reads from the files of a map */
export type MapScene = {
  look: SceneLook;
  weather?: number;
  scripts?: SceneScript[];
  /** Only known after the scripts were run */
  scriptMarkers?: ScriptMarker[];
  spawns: SceneSpawn[];
  models: SceneModel[];
  markers: SceneMarker[];
  pickups: ScenePickup[];
  /** Everything that has to be loaded, in bytes */
  size: number;
  /** Custom files that are used by a script, but it is not clear for which object */
  unknownFiles: number;
  /** Compiled, so nobody but the game can run them */
  hasProtectedScripts?: boolean;
};

export type LoadFile = (file: SceneFile) => Promise<ArrayBuffer>;

/** For what only a script creates */
export type SceneDetails = { models: SceneModel[]; looks: SceneLook[] };

/** The looks are weathers with the hour, like "76_0" */
export type LoadDetails = (ids: number[], looks: string[]) => Promise<SceneDetails>;

export type Property = { label: string; value: string; canCopy?: boolean };

/** What a visitor has clicked on. Only objects have a page, which needs the id. */
export type PickedObject = {
  id?: number;
  name: string;
  detail: string;
  properties: Property[];
  /** For the .map file of another map. Scripts have none. */
  mapLine?: string;
  script?: ScriptMarker;
  /** The destination of the teleport, and not where it starts */
  isExit?: boolean;
};
