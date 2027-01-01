import { LuaFactory } from 'wasmoon';
import wasmUrl from 'wasmoon/dist/glue.wasm?url';
import imitation from './mta.lua?raw';
import type { ScriptInput } from './run';

/** The imitation ends by itself after this time, and reports what it has found until then */
const MAX_SECONDS = 2.5;
const MAX_MEMORY = 128 * 1024 * 1024;

/** Scripts can't reach JavaScript at all. If they ever could, there is nothing left here that talks to someone. */
const NETWORK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'BroadcastChannel', 'importScripts', 'indexedDB', 'caches', 'Worker', 'navigator'];

const removeNetwork = () => {
  for (const name of NETWORK) Object.defineProperty(self, name, { value: undefined });
};

const run = async (input: ScriptInput) => {
  const engine = await new LuaFactory(new URL(wasmUrl, self.location.href).href).createEngine({ injectObjects: false, enableProxy: false, traceAllocations: true });
  removeNetwork();
  self.postMessage({ isReady: true });

  engine.global.setMemoryMax(MAX_MEMORY);
  engine.global.set('code', imitation);
  engine.global.set('input', { ...input, seconds: MAX_SECONDS });

  return JSON.parse(engine.doStringSync('local run = assert(load(code, "=mta", "t")) return run(input)'));
};

self.onmessage = async ({ data }: MessageEvent<ScriptInput>) => {
  try {
    self.postMessage({ result: await run(data) });
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
