import { parseDds } from './dds';
import { parseDff } from './dff';
import type { ParserRequest } from './parser';
import { parseTxd } from './txd';

const parse = ({ type, buffer, port }: ParserRequest) => {
  if (type === 'dff') return port.postMessage({ result: parseDff(buffer) });
  if (type === 'dds') return port.postMessage({ result: parseDds(buffer) });

  const images = parseTxd(buffer);
  // Handed over instead of copied, textures can be very large
  port.postMessage(
    { result: images },
    [...images.values()].map(({ pixels }) => pixels.buffer),
  );
};

self.onmessage = ({ data }: MessageEvent<ParserRequest>) => {
  try {
    parse(data);
  } catch (err) {
    data.port.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
