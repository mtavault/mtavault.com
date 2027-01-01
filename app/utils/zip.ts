import type { VariantType } from './resource';

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const END_SIGNATURE = 0x06054b50;
const END_SIZE = 22;
const MAX_COMMENT_SIZE = 0xffff;

const ENTRY_SIGNATURE = 0x02014b50;
const ENTRY_SIZE = 46;

const readBytes = async (file: Blob, start: number, end?: number) => new DataView(await file.slice(start, end).arrayBuffer());

/** The list of files is at the end of a zip, so even large ones are read in an instant */
async function readFileNames(file: File) {
  const tail = await readBytes(file, Math.max(0, file.size - END_SIZE - MAX_COMMENT_SIZE));

  let end = tail.byteLength - END_SIZE;
  while (end >= 0 && tail.getUint32(end, true) !== END_SIGNATURE) end--;
  if (end < 0) throw new Error('This zip could not be read. It may be damaged.');

  const count = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  const start = tail.getUint32(end + 16, true);
  const list = await readBytes(file, start, start + size);

  const names: string[] = [];
  let position = 0;

  for (let i = 0; i < count; i++) {
    // Rare formats like zip64 are left to the API
    if (position + ENTRY_SIZE > list.byteLength || list.getUint32(position, true) !== ENTRY_SIGNATURE) return;

    const nameLength = list.getUint16(position + 28, true);
    const extraLength = list.getUint16(position + 30, true);
    const commentLength = list.getUint16(position + 32, true);
    if (position + ENTRY_SIZE + nameLength > list.byteLength) return;

    const name = new TextDecoder().decode(new Uint8Array(list.buffer, position + ENTRY_SIZE, nameLength));
    names.push(
      name
        .replaceAll('\\', '/')
        .replace(/^\.?\//, '')
        .toLowerCase(),
    );
    position += ENTRY_SIZE + nameLength + extraLength + commentLength;
  }

  return names;
}

/** Finds the usual mistakes before a large file is uploaded. The API still checks everything. */
export async function checkUploadFile(file: File, type: VariantType) {
  if (!/\.zip$/i.test(file.name)) throw new Error(`Your ${type} must be a .zip file.`);

  if (file.size > MAX_FILE_SIZE) throw new Error(`Your ${type} can be up to 100 MB.`);

  const names = await readFileNames(file);
  if (!names) return;

  if (type === 'model') {
    if (!names.some((name) => /\.(dff|txd)$/.test(name))) throw new Error('There is no .dff or .txd file in this zip');

    return;
  }

  if (!names.includes('meta.xml')) {
    const isNested = names.some((name) => name.endsWith('/meta.xml'));
    if (isNested) throw new Error('The meta.xml is inside a folder. Please zip the files themselves, without the surrounding folder.');

    // Resources can also be texture packs, which have none. The API knows which kinds need it.
    if (type === 'map') throw new Error('There is no meta.xml in this zip');
  }

  if (type === 'map' && !names.some((name) => name.endsWith('.map'))) throw new Error('There is no .map file in this zip');
}
