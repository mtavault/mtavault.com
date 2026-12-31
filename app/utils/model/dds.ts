import { readText, slice } from './chunks';
import { decodeBlocks, type TextureImage } from './txd';

const MAGIC = 0x20534444;
const HEADER_SIZE = 128;

const HAS_ALPHA = 0x1;
const HAS_ONLY_ALPHA = 0x2;
const IS_COMPRESSED = 0x4;
const IS_GRAY = 0x20000;

type Channel = { mask: number; shift: number; max: number };

/** Only the largest picture of the file, the smaller copies behind it look the same */
export function parseDds(buffer: ArrayBuffer): TextureImage {
  const data = new DataView(buffer);
  if (data.getUint32(0, true) !== MAGIC) throw new Error('This is not a DDS file');

  const height = data.getUint32(12, true);
  const width = data.getUint32(16, true);
  const content = new Uint8Array(buffer, HEADER_SIZE);

  if (!(data.getUint32(80, true) & IS_COMPRESSED)) return { width, height, pixels: decodeMasks(data, content, width, height) };

  const compression = Number(readText(slice(data, 84, 4)).match(/^DXT([1-5])$/)?.[1] ?? NaN);
  if (Number.isNaN(compression)) throw new Error('This compression is not supported');

  return { width, height, pixels: decodeBlocks({ width, height, compression }, content) };
}

/** The file tells which bits belong to which color */
function decodeMasks(data: DataView, content: Uint8Array, width: number, height: number) {
  const flags = data.getUint32(80, true);
  const bytes = data.getUint32(88, true) / 8;
  if (![1, 2, 3, 4].includes(bytes)) throw new Error('This texture format is not supported');
  if (!width || !height || content.length < width * height * bytes) throw new Error('The texture is shorter than it should be');

  const [red, green, blue, alpha] = [92, 96, 100, 104].map((position) => getChannel(data.getUint32(position, true)));
  const hasColors = !(flags & HAS_ONLY_ALPHA);
  const hasAlpha = Boolean(flags & (HAS_ALPHA | HAS_ONLY_ALPHA));
  const isGray = Boolean(flags & IS_GRAY);
  const pixels = new Uint8Array(width * height * 4);

  for (let i = 0; i < width * height; i++) {
    let value = 0;
    for (let byte = 0; byte < bytes; byte++) value |= content[i * bytes + byte]! << (byte * 8);

    if (hasColors) {
      pixels[i * 4] = readChannel(value, red!);
      pixels[i * 4 + 1] = readChannel(value, isGray ? red! : green!);
      pixels[i * 4 + 2] = readChannel(value, isGray ? red! : blue!);
    }
    pixels[i * 4 + 3] = hasAlpha ? readChannel(value, alpha!) : 255;
  }

  return pixels;
}

function getChannel(mask: number): Channel {
  const shift = mask ? Math.clz32(1) - Math.clz32(mask & -mask) : 0;

  return { mask, shift, max: mask >>> shift };
}

const readChannel = (value: number, { mask, shift, max }: Channel) => (max ? Math.round((((value & mask) >>> shift) * 255) / max) : 0);
