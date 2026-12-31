import { ChunkType, findChunk, readChunks, readText, slice, type Chunk } from './chunks';

export type Frame = { name: string; rotation: number[]; position: number[]; parent: number; bone?: Bone };

/** Connects the frames with the skeleton of a skin, only the root lists all bones */
type Bone = { id: number; idsByIndex: Map<number, number> };

export type DffTexture = { name: string; wrapU: number; wrapV: number };

export type DffMaterial = { color: [number, number, number, number]; texture?: DffTexture };

/** A lamp that glows and lights up what is around it */
export type DffLight = { position: [number, number, number]; color: [number, number, number]; /** Radius of the glow */ size: number; range: number };

export type DffGeometry = {
  positions: Float32Array;
  normals?: Float32Array;
  uvs?: Float32Array;
  /** Light that is baked into the model, four bytes for every vertex */
  colors?: Uint8Array;
  /** The same for the night */
  nightColors?: Uint8Array;
  /** Three vertices for every triangle */
  triangles: Uint32Array;
  /** One material for every triangle */
  triangleMaterials: Uint16Array;
  materials: DffMaterial[];
  usesMaterialColor: boolean;
  /** Where the bones were while the skin was made, as inverted 4x4 matrices */
  bones?: Float32Array[];
  lights: DffLight[];
};

export type DffModel = {
  frames: Frame[];
  geometries: DffGeometry[];
  /** Connects the geometries with their place in the model */
  atomics: { frame: number; geometry: number }[];
};

const FRAME_SIZE = 56;
const TRIANGLE_SIZE = 8;

const EFFECT_HEADER_SIZE = 20;
const LIGHT_EFFECT = 0;
const LIGHT_SIZE = 76;
const HAS_NO_GLOW = 0x08;
/** Turned off, and only on while it rains */
const HIDDEN_LIGHT_MODES = [9, 10];
/** Far more than any model of the game has */
const MAX_LIGHTS = 300;

const HAS_ONE_UV = 0x04;
const HAS_COLORS = 0x08;
const HAS_MATERIAL_COLOR = 0x40;
const HAS_TWO_UVS = 0x80;

/** Older files store the light settings between the sizes and the vertices */
const VERSION_WITHOUT_LIGHT = 0x34000;

export function parseDff(buffer: ArrayBuffer): DffModel {
  const clump = readChunks(findChunk(readChunks(new DataView(buffer)), ChunkType.CLUMP).data);

  return {
    frames: readFrames(findChunk(clump, ChunkType.FRAME_LIST)),
    geometries: ofType(readChunks(findChunk(clump, ChunkType.GEOMETRY_LIST).data), ChunkType.GEOMETRY).map(readGeometry),
    atomics: ofType(clump, ChunkType.ATOMIC).map(readAtomic),
  };
}

const ofType = (chunks: Chunk[], type: number) => chunks.filter((chunk) => chunk.type === type);

function readFrames(list: Chunk): Frame[] {
  const chunks = readChunks(list.data);
  const { data } = findChunk(chunks, ChunkType.STRUCT);
  const extensions = ofType(chunks, ChunkType.EXTENSION);

  return Array.from({ length: checkCount(data.getUint32(0, true), data, FRAME_SIZE) }, (_, index) => {
    const start = 4 + index * FRAME_SIZE;
    const floats = Array.from({ length: 12 }, (_, i) => data.getFloat32(start + i * 4, true));
    const extension = extensions[index];
    const plugins = extension ? readChunks(extension.data) : [];
    const name = plugins.find((chunk) => chunk.type === ChunkType.FRAME_NAME);
    const bone = plugins.find((chunk) => chunk.type === ChunkType.BONE);

    return {
      name: name ? readText(name.data).trim().toLowerCase() : '',
      rotation: floats.slice(0, 9),
      position: floats.slice(9),
      parent: data.getInt32(start + 48, true),
      bone: bone && readBone(bone.data),
    };
  });
}

function readBone(data: DataView): Bone {
  const idsByIndex = new Map<number, number>();
  const count = checkCount(data.getUint32(8, true), data, 12);

  for (let i = 0; i < count; i++) idsByIndex.set(data.getUint32(24 + i * 12, true), data.getInt32(20 + i * 12, true));

  return { id: data.getInt32(4, true), idsByIndex };
}

function readAtomic(atomic: Chunk) {
  const { data } = findChunk(readChunks(atomic.data), ChunkType.STRUCT);

  return { frame: data.getUint32(0, true), geometry: data.getUint32(4, true) };
}

function readGeometry(geometry: Chunk): DffGeometry {
  const chunks = readChunks(geometry.data);
  const { data, version } = findChunk(chunks, ChunkType.STRUCT);

  const flags = data.getUint16(0, true);
  const isNative = data.getUint8(3) > 0;
  if (isNative) throw new Error('This model was made for a console');

  const uvCount = data.getUint8(2) || (flags & HAS_TWO_UVS ? 2 : flags & HAS_ONE_UV ? 1 : 0);
  const triangleCount = checkCount(data.getUint32(4, true), data, TRIANGLE_SIZE);
  const vertexCount = data.getUint32(8, true);
  let position = version < VERSION_WITHOUT_LIGHT ? 28 : 16;

  /** Copied, as the values of a view would have to start at a multiple of four */
  const read = (size: number) => {
    const view = slice(data, position, size);
    position += size;

    return view.buffer.slice(view.byteOffset, view.byteOffset + size);
  };

  const colors = flags & HAS_COLORS ? new Uint8Array(read(vertexCount * 4)) : undefined;
  const uvs = uvCount ? new Float32Array(read(vertexCount * 8)) : undefined;
  if (uvCount > 1) position += (uvCount - 1) * vertexCount * 8;

  const materials = readMaterials(findChunk(chunks, ChunkType.MATERIAL_LIST));
  const stored = readTriangles(new Uint16Array(read(triangleCount * TRIANGLE_SIZE)), vertexCount);
  const { triangles, triangleMaterials } = (hasLostMaterials(stored, materials) && readMeshList(chunks, vertexCount, materials.length)) || stored;

  // The bounding sphere is not needed
  position += 16;
  const hasPositions = data.getUint32(position, true);
  const hasNormals = data.getUint32(position + 4, true);
  position += 8;

  return {
    positions: hasPositions ? cleanPositions(new Float32Array(read(vertexCount * 12)), triangles) : new Float32Array(),
    normals: hasNormals ? new Float32Array(read(vertexCount * 12)) : undefined,
    uvs,
    colors,
    nightColors: readNightColors(chunks, vertexCount),
    triangles,
    triangleMaterials,
    materials,
    usesMaterialColor: (flags & HAS_MATERIAL_COLOR) > 0,
    bones: readSkin(chunks, vertexCount),
    lights: readLights(chunks),
  };
}

/** A single broken vertex would hide the whole model */
function cleanPositions(values: Float32Array, triangles: Uint32Array) {
  const positions = values.map((value) => (Number.isFinite(value) ? value : 0));
  if (!triangles.length) return positions;

  const used = new Set(triangles);
  const replacement = positions.slice(triangles[0]! * 3, triangles[0]! * 3 + 3);

  // Leftovers are never visible but can be extremely far away, which would make the model look tiny
  for (let vertex = 0; vertex < positions.length / 3; vertex++) {
    if (!used.has(vertex)) positions.set(replacement, vertex * 3);
  }

  return positions;
}

function findPlugin(chunks: Chunk[], type: number) {
  const extension = chunks.find((chunk) => chunk.type === ChunkType.EXTENSION);

  return extension && readChunks(extension.data).find((chunk) => chunk.type === type);
}

function readNightColors(chunks: Chunk[], vertexCount: number) {
  const data = findPlugin(chunks, ChunkType.NIGHT_COLORS)?.data;
  // Starts with a number that is 0 if there are no colors
  if (!data || data.byteLength < 4 + vertexCount * 4 || !data.getUint32(0, true)) return;

  return new Uint8Array(data.buffer, data.byteOffset + 4, vertexCount * 4).slice();
}

/** Models can also contain other effects, like particles and places for people */
function readLights(chunks: Chunk[]) {
  const data = findPlugin(chunks, ChunkType.EFFECTS)?.data;
  const lights: DffLight[] = [];
  let position = 4;

  while (data && position + EFFECT_HEADER_SIZE <= data.byteLength && lights.length < MAX_LIGHTS) {
    const type = data.getUint32(position + 12, true);
    const size = data.getUint32(position + 16, true);
    const start = position + EFFECT_HEADER_SIZE;
    if (start + size > data.byteLength) break;

    const light = type === LIGHT_EFFECT && size >= LIGHT_SIZE && readLight(data, position);
    if (light) lights.push(light);

    position = start + size;
  }

  return lights;
}

function readLight(data: DataView, position: number): DffLight | undefined {
  const start = position + EFFECT_HEADER_SIZE;
  if (HIDDEN_LIGHT_MODES.includes(data.getUint8(start + 20))) return;

  const [x, y, z, range, size] = [position, position + 4, position + 8, start + 8, start + 12].map((offset) => data.getFloat32(offset, true)) as [number, number, number, number, number];
  if (![x, y, z, range, size].every(Number.isFinite)) return;

  const hasGlow = !(data.getUint8(start + 24) & HAS_NO_GLOW);

  return { position: [x, y, z], color: [data.getUint8(start), data.getUint8(start + 1), data.getUint8(start + 2)], size: hasGlow ? Math.max(size, 0) : 0, range: Math.max(range, 0) };
}

function readSkin(chunks: Chunk[], vertexCount: number) {
  const skin = findPlugin(chunks, ChunkType.SKIN);
  if (!skin) return;

  const { data } = skin;
  const count = data.getUint8(0);
  const usedBones = data.getUint8(1);
  // Older files have another number in front of every matrix
  const gap = usedBones ? 0 : 4;
  // Behind the bones and weights of every vertex
  const start = 4 + usedBones + vertexCount * 20;
  if (start + count * (64 + gap) > data.byteLength) return;

  return Array.from({ length: count }, (_, bone) => Float32Array.from({ length: 16 }, (_, i) => data.getFloat32(start + bone * (64 + gap) + gap + i * 4, true)));
}

type Triangles = Pick<DffGeometry, 'triangles' | 'triangleMaterials'>;

/** Every triangle is stored as its second vertex, first vertex, material and third vertex */
function readTriangles(values: Uint16Array, vertexCount: number): Triangles {
  const count = values.length / 4;
  const triangles = new Uint32Array(count * 3);
  const triangleMaterials = new Uint16Array(count);

  for (let i = 0; i < count; i++) {
    triangles[i * 3] = values[i * 4 + 1]!;
    triangles[i * 3 + 1] = values[i * 4]!;
    triangles[i * 3 + 2] = values[i * 4 + 3]!;
    triangleMaterials[i] = values[i * 4 + 2]!;
  }

  if (triangles.some((vertex) => vertex >= vertexCount)) throw new Error('A triangle uses a vertex that does not exist');

  return { triangles, triangleMaterials };
}

/** Some tools give every triangle the same material. Nobody notices it in the game, which only uses the mesh list. */
const hasLostMaterials = ({ triangleMaterials }: Triangles, materials: DffMaterial[]) => materials.length > 1 && triangleMaterials.every((material) => material === triangleMaterials[0]);

/** The same triangles again, sorted by material. Returns nothing if the list can't be used. */
function readMeshList(chunks: Chunk[], vertexCount: number, materialCount: number): Triangles | undefined {
  const data = findPlugin(chunks, ChunkType.MESH_LIST)?.data;
  if (!data || data.byteLength < 12) return;

  const isStrip = data.getUint32(0, true) === 1;
  const triangles: number[] = [];
  const triangleMaterials: number[] = [];
  let position = 12;

  for (let mesh = 0; mesh < data.getUint32(4, true); mesh++) {
    if (position + 8 > data.byteLength) return;

    const count = data.getUint32(position, true);
    const material = data.getUint32(position + 4, true);
    const start = position + 8;
    position = start + count * 4;
    if (position > data.byteLength || material >= materialCount) return;

    const vertices = Array.from({ length: count }, (_, index) => data.getUint32(start + index * 4, true));
    if (vertices.some((vertex) => vertex >= vertexCount)) return;

    for (const triangle of toTriangles(vertices, isStrip)) {
      triangles.push(...triangle);
      triangleMaterials.push(material);
    }
  }

  if (!triangles.length) return;

  return { triangles: Uint32Array.from(triangles), triangleMaterials: Uint16Array.from(triangleMaterials) };
}

/** In a strip, every vertex forms a triangle with the two before it */
function toTriangles(vertices: number[], isStrip: boolean) {
  const triangles: [number, number, number][] = [];

  for (let i = 0; i + 2 < vertices.length; i += isStrip ? 1 : 3) {
    const [a, b, c] = [vertices[i]!, vertices[i + 1]!, vertices[i + 2]!];
    // Only connects two parts of a strip
    if (a === b || b === c || a === c) continue;

    // Every second one is stored the other way around
    triangles.push(isStrip && i % 2 ? [b, a, c] : [a, b, c]);
  }

  return triangles;
}

function readMaterials(list: Chunk): DffMaterial[] {
  const chunks = readChunks(list.data);
  const { data } = findChunk(chunks, ChunkType.STRUCT);
  const stored = ofType(chunks, ChunkType.MATERIAL).map(readMaterial);
  const materials: DffMaterial[] = [];
  let next = 0;

  for (let i = 0; i < checkCount(data.getUint32(0, true), data, 4); i++) {
    // A material that was already used is only stored as its number
    const index = data.getInt32(4 + i * 4, true);
    const material = index < 0 ? stored[next++] : materials[index];
    if (!material) throw new Error('A material is missing');

    materials.push(material);
  }

  return materials;
}

function readMaterial(material: Chunk): DffMaterial {
  const chunks = readChunks(material.data);
  const { data } = findChunk(chunks, ChunkType.STRUCT);
  const texture = chunks.find((chunk) => chunk.type === ChunkType.TEXTURE);

  return {
    color: [data.getUint8(4), data.getUint8(5), data.getUint8(6), data.getUint8(7)],
    texture: texture && readTexture(texture),
  };
}

function readTexture(texture: Chunk): DffTexture {
  const chunks = readChunks(texture.data);
  const addressing = findChunk(chunks, ChunkType.STRUCT).data.getUint8(1);

  return { name: readText(findChunk(chunks, ChunkType.STRING).data).toLowerCase(), wrapU: addressing & 0x0f, wrapV: addressing >> 4 };
}

/** A broken file could ask for billions of items */
function checkCount(count: number, data: DataView, itemSize: number) {
  if (count * itemSize > data.byteLength) throw new Error('The file is shorter than it should be');

  return count;
}
