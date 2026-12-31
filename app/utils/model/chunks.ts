/** The game stores models and textures as nested chunks, a format of the RenderWare engine */
export type Chunk = { type: number; version: number; data: DataView };

export const ChunkType = {
  STRUCT: 0x01,
  STRING: 0x02,
  EXTENSION: 0x03,
  TEXTURE: 0x06,
  MATERIAL: 0x07,
  MATERIAL_LIST: 0x08,
  FRAME_LIST: 0x0e,
  GEOMETRY: 0x0f,
  CLUMP: 0x10,
  ATOMIC: 0x14,
  TEXTURE_NATIVE: 0x15,
  TEXTURE_DICTIONARY: 0x16,
  GEOMETRY_LIST: 0x1a,
  SKIN: 0x116,
  BONE: 0x11e,
  MESH_LIST: 0x50e,
  EFFECTS: 0x253f2f8,
  NIGHT_COLORS: 0x253f2f9,
  FRAME_NAME: 0x253f2fe,
};

const HEADER_SIZE = 12;

export function readChunks(data: DataView): Chunk[] {
  const chunks: Chunk[] = [];
  let position = 0;

  while (position + HEADER_SIZE <= data.byteLength) {
    const type = data.getUint32(position, true);
    const claimedSize = data.getUint32(position + 4, true);
    const version = data.getUint32(position + 8, true);
    position += HEADER_SIZE;

    // Files are often filled up with zeros
    if (!type) break;

    // Some tools write a size that is slightly too large, the game doesn't care about it either
    const size = Math.min(claimedSize, data.byteLength - position);

    chunks.push({ type, version: readVersion(version), data: slice(data, position, size) });
    position += size;
  }

  return chunks;
}

export function findChunk(chunks: Chunk[], type: number) {
  const chunk = chunks.find((item) => item.type === type);
  if (!chunk) throw new Error(`Chunk ${type} is missing`);

  return chunk;
}

/** Throws if the file is shorter than it claims to be, so broken sizes never reserve memory */
export const slice = (data: DataView, start: number, size: number) => new DataView(data.buffer, data.byteOffset + start, size);

export function readText(data: DataView) {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const end = bytes.indexOf(0);

  return new TextDecoder('windows-1252').decode(end < 0 ? bytes : bytes.subarray(0, end));
}

const readVersion = (value: number) => (value & 0xffff0000 ? (((value >>> 14) & 0x3ff00) + 0x30000) | ((value >>> 16) & 0x3f) : value << 8);
