import { ChunkType, findChunk, readChunks, readText, slice } from './chunks';

export type TextureImage = { width: number; height: number; pixels: Uint8Array };

type Header = { width: number; height: number; format: number; compression: number };

const HEADER_SIZE = 88;

const PLATFORM_D3D9 = 9;
const PLATFORMS = [8, PLATFORM_D3D9];

const FORMAT_MASK = 0x0f00;
const HAS_256_COLORS = 0x2000;
const HAS_16_COLORS = 0x4000;
const IS_COMPRESSED = 0x08;

const RasterFormat = { ARGB1555: 0x0100, RGB565: 0x0200, ARGB4444: 0x0300, GRAY8: 0x0400, ARGB8888: 0x0500, RGB888: 0x0600, RGB555: 0x0a00 };

/** Names are in lower case, the game doesn't care about it either */
export function parseTxd(buffer: ArrayBuffer): Map<string, TextureImage> {
  const dictionary = findChunk(readChunks(new DataView(buffer)), ChunkType.TEXTURE_DICTIONARY);
  const images = new Map<string, TextureImage>();

  for (const { type, data } of readChunks(dictionary.data)) {
    if (type !== ChunkType.TEXTURE_NATIVE) continue;

    try {
      const struct = findChunk(readChunks(data), ChunkType.STRUCT).data;
      images.set(readText(slice(struct, 8, 32)).toLowerCase(), readImage(struct));
    } catch {
      // The model is still worth looking at without one of its textures
    }
  }

  return images;
}

function readImage(data: DataView): TextureImage {
  const platform = data.getUint32(0, true);
  if (!PLATFORMS.includes(platform)) throw new Error('This texture was made for a console');

  const header: Header = {
    format: data.getUint32(72, true),
    width: data.getUint16(80, true),
    height: data.getUint16(82, true),
    compression: readCompression(data, platform),
  };
  const colorCount = header.format & HAS_256_COLORS ? 256 : header.format & HAS_16_COLORS ? 32 : 0;
  const palette = toBytes(slice(data, HEADER_SIZE, colorCount * 4));

  // The smaller copies behind the first one are created by the browser
  const start = HEADER_SIZE + palette.length;
  const content = toBytes(slice(data, start + 4, data.getUint32(start, true)));

  return { width: header.width, height: header.height, pixels: decode(header, content, palette) };
}

/** Number of the DXT format, 0 if it is not compressed */
function readCompression(data: DataView, platform: number) {
  const flags = data.getUint8(87);
  if (platform !== PLATFORM_D3D9) return flags;

  if (!(flags & IS_COMPRESSED)) return 0;

  return Number(readText(slice(data, 76, 4)).match(/^DXT([1-5])$/)?.[1] ?? NaN);
}

const toBytes = (data: DataView) => new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

function decode(header: Header, content: Uint8Array, palette: Uint8Array) {
  if (Number.isNaN(header.compression)) throw new Error('This compression is not supported');

  if (header.compression) return decodeBlocks(header, content);

  if (palette.length) return decodePalette(header, content, palette);

  return decodePixels(header, content);
}

function createPixels({ width, height }: Header, content: Uint8Array, bitsPerPixel: number) {
  if (!width || !height || content.length < (width * height * bitsPerPixel) / 8) throw new Error('The texture is shorter than it should be');

  return new Uint8Array(width * height * 4);
}

function decodePalette(header: Header, content: Uint8Array, palette: Uint8Array) {
  const pixels = createPixels(header, content, 8);

  for (let i = 0; i < pixels.length / 4; i++) pixels.set(palette.subarray(content[i]! * 4, content[i]! * 4 + 4), i * 4);

  return pixels;
}

function decodePixels(header: Header, content: Uint8Array) {
  const format = header.format & FORMAT_MASK;

  if (format === RasterFormat.ARGB8888 || format === RasterFormat.RGB888) return decodeBgra(header, content, format === RasterFormat.ARGB8888);

  if (format === RasterFormat.GRAY8) return decodeGray(header, content);

  return decodeShorts(header, content, format);
}

function decodeBgra(header: Header, content: Uint8Array, hasAlpha: boolean) {
  const pixels = createPixels(header, content, 32);

  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = content[i + 2]!;
    pixels[i + 1] = content[i + 1]!;
    pixels[i + 2] = content[i]!;
    pixels[i + 3] = hasAlpha ? content[i + 3]! : 255;
  }

  return pixels;
}

function decodeGray(header: Header, content: Uint8Array) {
  const pixels = createPixels(header, content, 8);

  for (let i = 0; i < pixels.length / 4; i++) {
    pixels.fill(content[i]!, i * 4, i * 4 + 3);
    pixels[i * 4 + 3] = 255;
  }

  return pixels;
}

function decodeShorts(header: Header, content: Uint8Array, format: number) {
  const pixels = createPixels(header, content, 16);

  for (let i = 0; i < pixels.length / 4; i++) pixels.set(readShort(content[i * 2]! | (content[i * 2 + 1]! << 8), format), i * 4);

  return pixels;
}

function readShort(value: number, format: number): number[] {
  const scale = (shift: number, bits: number) => Math.round((((value >> shift) & ((1 << bits) - 1)) * 255) / ((1 << bits) - 1));

  switch (format) {
    case RasterFormat.RGB565:
      return [scale(11, 5), scale(5, 6), scale(0, 5), 255];
    case RasterFormat.ARGB4444:
      return [scale(8, 4), scale(4, 4), scale(0, 4), scale(12, 4)];
    case RasterFormat.ARGB1555:
      return [scale(10, 5), scale(5, 5), scale(0, 5), scale(15, 1)];
    case RasterFormat.RGB555:
      return [scale(10, 5), scale(5, 5), scale(0, 5), 255];
    default:
      throw new Error('This texture format is not supported');
  }
}

/** DXT stores blocks of 4x4 pixels. Decoded here, as many phones can't read it. */
export function decodeBlocks(header: Pick<Header, 'width' | 'height' | 'compression'>, content: Uint8Array) {
  const { width, height, compression } = header;
  const blockSize = compression === 1 ? 8 : 16;
  const columns = Math.ceil(width / 4);
  const rows = Math.ceil(height / 4);
  if (!columns || !rows || content.length < columns * rows * blockSize) throw new Error('The texture is shorter than it should be');

  const pixels = new Uint8Array(width * height * 4);
  const block = new Uint8Array(64);
  const colors = new Uint8Array(16).fill(255);

  for (let i = 0; i < columns * rows; i++) {
    const start = i * blockSize;
    decodeColors(content, start + blockSize - 8, block, colors, compression === 1);
    if (compression === 2 || compression === 3) decodeAlpha(content, start, block);
    if (compression > 3) decodeSmoothAlpha(content, start, block);

    copyBlock(block, pixels, width, height, (i % columns) * 4, Math.floor(i / columns) * 4);
  }

  return pixels;
}

function copyBlock(block: Uint8Array, pixels: Uint8Array, width: number, height: number, left: number, top: number) {
  const size = Math.min(4, width - left) * 4;

  for (let row = 0; row < Math.min(4, height - top); row++) pixels.set(block.subarray(row * 16, row * 16 + size), ((top + row) * width + left) * 4);
}

/** Two colors are stored, the others are between them. Runs for every block, so nothing new is created in here. */
function decodeColors(content: Uint8Array, start: number, block: Uint8Array, colors: Uint8Array, canBeTransparent: boolean) {
  const first = content[start]! | (content[start + 1]! << 8);
  const second = content[start + 2]! | (content[start + 3]! << 8);
  const isTransparent = canBeTransparent && first <= second;

  for (let channel = 0; channel < 3; channel++) {
    const a = readColorChannel(first, channel);
    const b = readColorChannel(second, channel);
    colors[channel] = a;
    colors[4 + channel] = b;
    colors[8 + channel] = isTransparent ? (a + b) / 2 : (a * 2 + b) / 3;
    colors[12 + channel] = isTransparent ? 0 : (a + b * 2) / 3;
  }

  colors[15] = isTransparent ? 0 : 255;

  for (let i = 0; i < 16; i++) {
    const color = ((content[start + 4 + (i >> 2)]! >> ((i % 4) * 2)) & 3) * 4;
    block[i * 4] = colors[color]!;
    block[i * 4 + 1] = colors[color + 1]!;
    block[i * 4 + 2] = colors[color + 2]!;
    block[i * 4 + 3] = colors[color + 3]!;
  }
}

/** Red and blue have five bits, green has six */
function readColorChannel(color: number, channel: number) {
  if (channel === 1) return (((color >> 5) & 0x3f) * 255) / 63;

  return (((channel ? color : color >> 11) & 0x1f) * 255) / 31;
}

function decodeAlpha(content: Uint8Array, start: number, block: Uint8Array) {
  for (let i = 0; i < 16; i++) block[i * 4 + 3] = ((content[start + (i >> 1)]! >> ((i % 2) * 4)) & 0x0f) * 17;
}

function decodeSmoothAlpha(content: Uint8Array, start: number, block: Uint8Array) {
  const a = content[start]!;
  const b = content[start + 1]!;
  const steps = a > b ? 7 : 5;

  const values = [a, b];
  for (let i = 1; i < steps; i++) values.push((a * (steps - i) + b * i) / steps);
  if (a <= b) values.push(0, 255);

  for (let i = 0; i < 16; i++) {
    const bit = i * 3;
    const byte = start + 2 + (bit >> 3);
    const bits = content[byte]! | ((content[byte + 1] ?? 0) << 8);
    block[i * 4 + 3] = values[(bits >> (bit % 8)) & 7]!;
  }
}
