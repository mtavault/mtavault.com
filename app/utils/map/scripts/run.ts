import type { Position, SceneScript } from '../types';

/** Milliseconds to download and start Lua, and for the scripts themselves */
const MAX_START_DURATION = 15_000;
const MAX_DURATION = 5_000;

export type ScriptInput = {
  scripts: SceneScript[];
  /** One in each line, with the model, the position and the rotation */
  objects: string;
  /** One in each line, like "x y z size red green blue alpha|type|name" */
  markers: string;
  weather: number;
  hour: number;
};

/** Only has what a script has changed. Everything is a list of numbers. */
export type ScriptLook = { weather?: number[]; hour?: number[]; sky?: number[]; farClip?: number[]; fog?: number[]; water?: number[] };

export type ScriptTrigger = {
  position: Position;
  size: number;
  teleport?: { position: Position; rotation: Position; velocity?: Position };
  boost?: { velocity?: Position; factor?: number };
  gameSpeed?: number;
  look?: ScriptLook;
};

export type ScriptResult = {
  /** False if no script could be run */
  isStarted: boolean;
  look: ScriptLook;
  /** Model, position, rotation, scale, opacity, and 1 if it is double sided */
  objects: number[][];
  markers: { type: string; position: Position; size: number; color: number[] }[];
  /** Markers and zones that do something */
  triggers: ScriptTrigger[];
};

type Answer = { isReady?: true; result?: ScriptResult; error?: string };

/** Runs the scripts of a map in the background, separated from the page. They are stopped if they take too long. */
export const runScripts = (input: ScriptInput) =>
  new Promise<ScriptResult>((resolve, reject) => {
    const worker = new Worker(new URL('./sandbox.worker.ts', import.meta.url), { type: 'module' });
    const finish = (settle: () => void) => {
      clearTimeout(timer);
      worker.terminate();
      settle();
    };
    const stop = () => finish(() => reject(new Error('The scripts took too long')));
    let timer = setTimeout(stop, MAX_START_DURATION);

    worker.onerror = ({ message }) => finish(() => reject(new Error(message || 'The scripts could not be run')));
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data.isReady) {
        clearTimeout(timer);
        timer = setTimeout(stop, MAX_DURATION);
        return;
      }

      finish(() => (data.result ? resolve(data.result) : reject(new Error(data.error))));
    };
    worker.postMessage(input);
  });
