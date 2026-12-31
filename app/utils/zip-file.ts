/** `index` is the position in the zip, because two files can have the same name */
export type ZipFileEntry = { index: number; path: string; size: number; checksum: number; canDownload: boolean };
export type ZipTreeItem = { key: string; label: string; icon?: string; file?: ZipFileEntry; children?: ZipTreeItem[] };

/** A path that was made to be long can't slow down the page */
const MAX_DEPTH = 20;

const ICONS: [RegExp, string][] = [
  [/^(?:lua|luac|xml|html?|js|json|css|fx|hlsl|php)$/, 'fas:file-code'],
  [/^(?:png|jpe?g|gif|webp|bmp|dds|tga|svg)$/, 'fas:file-image'],
  [/^(?:mp3|ogg|wav|flac)$/, 'fas:file-audio'],
  [/^(?:dff|col|ifp)$/, 'fas:cube'],
  [/^(?:txd)$/, 'fas:image'],
  [/^map$/, 'fas:map'],
  [/^(?:txt|md|cfg|ini|csv)$/, 'fas:file-lines'],
];

export const getExtension = (path: string) => path.match(/\.([^./\\]+)$/)?.[1]?.toLowerCase() ?? '';

/** How a file is shown. The API can only send the ones that are not text. */
export function getFileKind(path: string): 'image' | 'texture' | 'model' | 'text' {
  const extension = getExtension(path);
  if (/^(?:png|jpe?g|gif|webp|bmp)$/.test(extension)) return 'image';
  if (/^(?:txd|dds)$/.test(extension)) return 'texture';

  return extension === 'dff' ? 'model' : 'text';
}

/** What the 3D view needs */
export const isModelFile = (path: string) => /^(?:dff|txd)$/.test(getExtension(path));

const getIcon = (path: string) => ICONS.find(([pattern]) => pattern.test(getExtension(path)))?.[1] ?? 'fas:file';

/** The file check writes all paths in small letters */
const normalizePath = (path: string) =>
  path
    .replaceAll('\\', '/')
    .replace(/^(?:\.?\/)+/, '')
    .toLowerCase();

/** `path` comes from a link and can be from the file check */
export function findZipFile(files: ZipFileEntry[], path: string, index?: string) {
  const matching = files.filter((file) => normalizePath(file.path) === normalizePath(path));

  return matching.find((file) => String(file.index) === index) ?? matching.find((file) => file.path === path) ?? matching[0];
}

/** The one that tells the most about an upload */
export const findMainFile = (files: ZipFileEntry[]) => files.filter(({ path }) => /(?:^|\/)meta\.xml$/i.test(path)).sort((a, b) => a.path.split('/').length - b.path.split('/').length)[0] ?? files[0];

function splitPath(path: string) {
  const parts = path.split('/');

  return parts.length > MAX_DEPTH ? [...parts.slice(0, MAX_DEPTH - 1), parts.slice(MAX_DEPTH - 1).join('/')] : parts;
}

/** The keys of all folders around a file */
export const getFolderKeys = (path: string) =>
  splitPath(path)
    .slice(0, -1)
    .map((_part, index, folders) => `${folders.slice(0, index + 1).join('/')}/`);

export const getFileKey = (file: ZipFileEntry) => `file-${file.index}`;

export function getZipTree(files: ZipFileEntry[]): ZipTreeItem[] {
  const root: ZipTreeItem[] = [];
  const folders = new Map<string, ZipTreeItem[]>();

  for (const file of files) {
    const parts = splitPath(file.path);
    let siblings = root;

    for (const [index, key] of getFolderKeys(file.path).entries()) {
      let children = folders.get(key);

      if (!children) {
        children = [];
        folders.set(key, children);
        siblings.push({ key, label: parts[index]!, children });
      }

      siblings = children;
    }

    siblings.push({ key: getFileKey(file), label: parts.at(-1)!, icon: getIcon(file.path), file });
  }

  for (const items of [root, ...folders.values()]) items.sort(compareItems);

  return root;
}

const compareItems = (a: ZipTreeItem, b: ZipTreeItem) => Number(Boolean(b.children)) - Number(Boolean(a.children)) || a.label.localeCompare(b.label, 'en', { numeric: true });
