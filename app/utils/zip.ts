import type { VariantType } from './resource';

const MAX_FILE_SIZE = 100 * 1024 * 1024;
/** Larger ones are never read completely, neither here nor by the API */
const MAX_META_SIZE = 1024 * 1024;

const END_SIGNATURE = 0x06054b50;
const END_SIZE = 22;
const MAX_COMMENT_SIZE = 0xffff;

const ENTRY_SIGNATURE = 0x02014b50;
const ENTRY_SIZE = 46;

const FILE_HEADER_SIZE = 30;
const STORED = 0;
const DEFLATED = 8;

type ZipEntry = { name: string; method: number; size: number; offset: number };

/** What a zip can be uploaded as, the most likely one comes first */
export type RecognizedTypes = [VariantType, ...VariantType[]];

const readBytes = async (file: Blob, start: number, end?: number) => new DataView(await file.slice(start, end).arrayBuffer());

/** The list of files is at the end of a zip, so even large ones are read in an instant */
async function readEntries(file: File) {
  const tail = await readBytes(file, Math.max(0, file.size - END_SIZE - MAX_COMMENT_SIZE));

  let end = tail.byteLength - END_SIZE;
  while (end >= 0 && tail.getUint32(end, true) !== END_SIGNATURE) end--;
  if (end < 0) throw new Error('This zip could not be read. It may be damaged.');

  const count = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  const start = tail.getUint32(end + 16, true);
  const list = await readBytes(file, start, start + size);

  const entries: ZipEntry[] = [];
  let position = 0;

  for (let i = 0; i < count; i++) {
    // Rare formats like zip64 are left to the API
    if (position + ENTRY_SIZE > list.byteLength || list.getUint32(position, true) !== ENTRY_SIGNATURE) return;

    const nameLength = list.getUint16(position + 28, true);
    const extraLength = list.getUint16(position + 30, true);
    const commentLength = list.getUint16(position + 32, true);
    if (position + ENTRY_SIZE + nameLength > list.byteLength) return;

    const name = new TextDecoder().decode(new Uint8Array(list.buffer, position + ENTRY_SIZE, nameLength));
    entries.push({
      name: name
        .replaceAll('\\', '/')
        .replace(/^\.?\//, '')
        .toLowerCase(),
      method: list.getUint16(position + 10, true),
      size: list.getUint32(position + 20, true),
      offset: list.getUint32(position + 42, true),
    });
    position += ENTRY_SIZE + nameLength + extraLength + commentLength;
  }

  return entries;
}

/** Returns nothing if the browser can't read it, like with a password */
async function readText(file: File, { method, size, offset }: ZipEntry) {
  if (size > MAX_META_SIZE || (method !== STORED && method !== DEFLATED)) return;

  try {
    const header = await readBytes(file, offset, offset + FILE_HEADER_SIZE);
    const start = offset + FILE_HEADER_SIZE + header.getUint16(26, true) + header.getUint16(28, true);
    const content = file.slice(start, start + size);
    const stream = method === DEFLATED ? content.stream().pipeThrough(new DecompressionStream('deflate-raw')) : content.stream();

    return await new Response(stream).text();
  } catch {
    return;
  }
}

async function readMeta(file: File, entries: ZipEntry[]) {
  const entry = entries.find(({ name }) => name === 'meta.xml');
  const text = entry && (await readText(file, entry))?.replace(/<!--[\s\S]*?-->/g, '');

  return {
    exists: Boolean(entry),
    // Without its content, the other files have to be enough
    hasMap: text === undefined || /<map\s/i.test(text),
    type: text
      ?.match(/<info\s[^>]*/i)?.[0]
      .match(/\stype\s*=\s*["']([^"']*)/i)?.[1]
      ?.trim()
      .toLowerCase(),
  };
}

const isMap = (name: string) => name.endsWith('.map');
const isModel = (name: string) => /\.(dff|txd)$/.test(name);

function checkFormat(file: File) {
  if (!/\.zip$/i.test(file.name)) throw new Error('Your upload must be a .zip file.');

  if (file.size > MAX_FILE_SIZE) throw new Error('Your upload can be up to 100 MB.');
}

/** Finds out what is in a zip, so nobody has to choose it. Returns nothing for the rare zips that can't be read here. */
export async function recognizeTypes(file: File): Promise<RecognizedTypes | undefined> {
  checkFormat(file);

  const entries = await readEntries(file);
  if (!entries) return;

  const names = entries.map(({ name }) => name);
  const meta = await readMeta(file, entries);
  const hasMap = names.some(isMap);
  const hasModel = names.some(isModel);

  // Only a mistake in the zip, `checkUploadFile` explains it
  if (!meta.exists && hasMap) return ['map'];

  const types: VariantType[] = [];
  const isGamemode = meta.type === 'gamemode';

  // Maps often have their own models and textures, and models often have scripts
  if (hasMap && (meta.hasMap || meta.type === 'map')) types.push('map');
  if (hasModel) types.push('model');
  // The API doesn't accept maps as resources
  if (meta.type !== 'map') types.push('resource');
  else if (!types.length) types.push('map');

  // These can contain maps and models for the players
  if (isGamemode) types.sort((a, b) => Number(b === 'resource') - Number(a === 'resource'));

  return types as RecognizedTypes;
}

/** Finds the usual mistakes before a large file is uploaded. The API still checks everything. */
export async function checkUploadFile(file: File, type: VariantType) {
  checkFormat(file);

  const names = (await readEntries(file))?.map(({ name }) => name);
  if (!names) return;

  if (type === 'model') {
    if (!names.some(isModel)) throw new Error('There is no .dff or .txd file in this zip');

    return;
  }

  if (!names.includes('meta.xml')) {
    const isNested = names.some((name) => name.endsWith('/meta.xml'));
    if (isNested) throw new Error('The meta.xml is inside a folder. Please zip the files themselves, without the surrounding folder.');

    // Resources can also be texture packs, which have none. The API knows which kinds need it.
    if (type === 'map') throw new Error('There is no meta.xml in this zip');
  }

  if (type === 'map' && !names.some(isMap)) throw new Error('There is no .map file in this zip');
}
