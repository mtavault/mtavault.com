type FilesLink = { url: string; /** Seconds */ expiresIn: number };
type FilesSource = { /** Where the API has the upload, like `/resource/:id` */ source: string; version?: string };
/** Two files can have the same path, but not the same index */
type FileQuery = { path: string } | { index: string };

/** Renewed a bit earlier, so a request never starts with a link that is about to expire */
const EXPIRY_MARGIN = 60_000;

/** The API only decides who can see an upload. Its files come from the CDN, with a link that works for a while. */
export function useFilesLink(getSource: () => FilesSource) {
  const { $api } = useNuxtApp();
  let current: { key: string; expiresAt: number; url: Promise<string> } | undefined;

  const requestLink = ({ source, version }: FilesSource) => {
    const key = `${source}/${version}`;
    const link = { key, expiresAt: Infinity, url: Promise.resolve('') };

    link.url = $api<FilesLink>(`${source}/files/link`, { query: { version } }).then(({ url, expiresIn }) => {
      link.expiresAt = Date.now() + expiresIn * 1000 - EXPIRY_MARGIN;

      return url;
    });
    // The next file tries it again
    link.url.catch(() => {
      if (current === link) current = undefined;
    });

    return link;
  };

  /** All files use the same link, also while it is still being requested */
  const getUrl = () => {
    const source = getSource();
    const isUsable = current?.key === `${source.source}/${source.version}` && current.expiresAt > Date.now();
    if (!isUsable) current = requestLink(source);

    return current!.url;
  };

  const getFileUrl = async (query: FileQuery) => `${await getUrl()}/content?${new URLSearchParams(query)}`;

  const loadFile = async (query: FileQuery) => $fetch<ArrayBuffer>(await getFileUrl(query), { responseType: 'arrayBuffer' });

  const loadJson = async <T>(path: string, query: Record<string, unknown>) => $fetch<T>(`${await getUrl()}/${path}`, { query }) as Promise<T>;

  return { getFileUrl, loadFile, loadJson };
}
