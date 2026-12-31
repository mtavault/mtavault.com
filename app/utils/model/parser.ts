import type { DffModel } from './dff';
import type { TextureImage } from './txd';

type Results = { dff: DffModel; txd: Map<string, TextureImage>; dds: TextureImage };

export type ParserRequest = { type: keyof Results; buffer: ArrayBuffer; port: MessagePort };

let worker: Worker | undefined;

const createWorker = () => {
  const created = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' });
  created.addEventListener('error', () => {
    if (worker === created) worker = undefined;
  });

  return created;
};

/** Reads a file in the background, the page would freeze for a moment otherwise */
export const parseModelFile = <T extends keyof Results>(type: T, buffer: ArrayBuffer) =>
  new Promise<Results[T]>((resolve, reject) => {
    const parser = (worker ??= createWorker());
    const { port1, port2 } = new MessageChannel();
    const fail = () => finish(() => reject(new Error('The files could not be read in the background')));
    const finish = (settle: () => void) => {
      parser.removeEventListener('error', fail);
      port1.close();
      settle();
    };

    parser.addEventListener('error', fail);
    port1.onmessage = ({ data }) => finish(() => (data.error ? reject(new Error(data.error)) : resolve(data.result)));
    parser.postMessage({ type, buffer, port: port2 } satisfies ParserRequest, [buffer, port2]);
  });
