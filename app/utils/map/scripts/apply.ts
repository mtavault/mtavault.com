import { PLACE_SIZE } from '../places';
import type { LoadDetails, MapScene, SceneDetails, SceneLook, SceneMarker, SceneModel, ScriptMarker } from '../types';
import { runScripts, type ScriptLook, type ScriptResult } from './run';

/** The same limits as in the API */
const MAX_MODELS = 800;
const MAX_LOOKS = 50;
/** Above this, a script has made up the number itself for an own model */
const MAX_MODEL_ID = 19_999;

const MARKER_TYPES = new Set(['corona', 'arrow', 'ring', 'cylinder', 'checkpoint']);

/** Many maps only have a script for the music */
const VISIBLE_CODE = /marker|object|createcol|weather|settime|gradient|fog|farclip|watercolor|velocity/i;

export const hasVisibleScripts = ({ scripts }: MapScene) => scripts?.some(({ code }) => VISIBLE_CODE.test(code)) ?? false;

/** Runs the scripts and adds what they do. Without this, the map only has what the API has found in their text. */
export async function applyScripts(map: MapScene, loadDetails: LoadDetails): Promise<MapScene> {
  const result = await runScripts({
    scripts: map.scripts ?? [],
    objects: map.models
      .filter(({ isFromScript }) => !isFromScript)
      .flatMap(listObjects)
      .join('\n'),
    markers: map.markers
      .filter(({ isFromScript }) => !isFromScript)
      .map(describeMarker)
      .join('\n'),
    weather: map.weather ?? 0,
    hour: map.look.hour,
  });
  if (!result.isStarted) throw new Error('None of the scripts could be run');

  const looks = [result.look, ...result.triggers.flatMap(({ look }) => look ?? [])];
  const details = await loadDetails(getMissingModels(map, result), [...new Set(looks.map((look) => getLookKey(look, map)))].slice(0, MAX_LOOKS));
  const getLook = createLooks(looks, map, details);

  return {
    ...map,
    look: getLook(result.look),
    models: [...map.models.filter(({ isFromScript }) => !isFromScript), ...createModels(result.objects, [...map.models, ...details.models])],
    markers: [...map.markers.filter(({ isFromScript }) => !isFromScript), ...result.markers.filter(isVisible).map(toSceneMarker)],
    scriptMarkers: result.triggers.map((trigger): ScriptMarker => ({ ...trigger, look: trigger.look && getLook(trigger.look) })),
  };
}

const listObjects = ({ id, places }: SceneModel) => Array.from({ length: places.length / PLACE_SIZE }, (_, index) => [id, ...places.slice(index * PLACE_SIZE, index * PLACE_SIZE + 6)].join(' '));

function describeMarker({ position, size, color, type, name = '' }: SceneMarker) {
  const channels = [1, 3, 5, 7].map((start) => Number.parseInt(color.slice(start, start + 2) || 'ff', 16));

  return `${[...position, size, ...channels].join(' ')}|${type}|${name.replace(/\n/g, '')}`;
}

function getMissingModels({ models }: MapScene, { objects }: ScriptResult) {
  const known = new Set(models.map(({ id }) => id));
  const ids = new Set(objects.map(([id]) => id!));

  return [...ids].filter((id) => !known.has(id) && Number.isInteger(id) && id > 0 && id <= MAX_MODEL_ID).slice(0, MAX_MODELS);
}

const getWeather = ({ weather }: ScriptLook, map: MapScene) => Math.min(Math.max(Math.round(weather?.[0] ?? map.weather ?? 0), 0), 255);

/** Every weather has its own colors for each hour, which only the API knows */
const getLookKey = (look: ScriptLook, map: MapScene) => `${getWeather(look, map)}_${look.hour?.[0] ?? map.look.hour}`;

function createLooks(looks: ScriptLook[], map: MapScene, details: SceneDetails) {
  const keys = [...new Set(looks.map((look) => getLookKey(look, map)))];

  return (look: ScriptLook): SceneLook => {
    const base = details.looks[keys.indexOf(getLookKey(look, map))] ?? map.look;
    const sky = look.sky?.map(toChannel);

    return {
      ...base,
      skyTop: (sky?.slice(0, 3) as SceneLook['skyTop']) ?? base.skyTop,
      skyBottom: (sky?.slice(3) as SceneLook['skyBottom']) ?? base.skyBottom,
      water: (look.water?.map(toChannel) as SceneLook['water']) ?? base.water,
      farClip: look.farClip?.[0] ?? base.farClip,
      fogStart: look.fog?.[0] ?? base.fogStart,
    };
  };
}

const toChannel = (value: number) => Math.min(Math.max(Math.round(value), 0), 255);

function createModels(objects: number[][], known: SceneModel[]) {
  const models = new Map<string, SceneModel>();

  // Scripts for the server and the player sometimes create the same ones
  for (const object of new Map(objects.map((object) => [object.join(), object])).values()) {
    const [id, x, y, z, rx, ry, rz, scale, opacity, isDoubleSided] = object as [number, number, number, number, number, number, number, number, number, number];
    const original = known.find((model) => model.id === id);
    if (!original || !opacity || !scale) continue;

    const key = `${id}/${isDoubleSided}`;
    const model = models.get(key) ?? { ...original, isFromScript: true, isDoubleSided: original.isDoubleSided || isDoubleSided === 1, places: [] };
    models.set(key, model);
    model.places.push(x, y, z, rx, ry, rz, scale, opacity);
  }

  return [...models.values()];
}

type ResultMarker = ScriptResult['markers'][number];

/** Most of them are only there to start something. A black corona doesn't glow. */
function isVisible({ type, color }: ResultMarker) {
  const [red = 0, green = 0, blue = 0, alpha = 255] = color;

  return alpha > 0 && (type !== 'corona' || red + green + blue > 0);
}

const toSceneMarker = ({ type, position, size, color }: ResultMarker): SceneMarker => ({
  type: MARKER_TYPES.has(type) ? type : 'checkpoint',
  position,
  size,
  color: `#${color.map((channel) => toChannel(channel).toString(16).padStart(2, '0')).join('')}`,
});
