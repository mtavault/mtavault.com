const SCHEME = /^[a-z][a-z\d+.-]*:/i;
const ALLOWED_SCHEMES = ['http:', 'https:', 'mailto:'];

/** "mtavault.com" becomes "https://mtavault.com". Undefined if it can't be a link. */
export function parseLink(text: string) {
  const value = text.trim();
  if (!value || /\s/.test(value)) return undefined;

  const url = URL.parse(SCHEME.test(value) ? value : `https://${value}`);
  if (!url || !ALLOWED_SCHEMES.includes(url.protocol)) return undefined;

  // Without a dot it's most likely a typo
  return url.protocol === 'mailto:' || url.hostname.includes('.') ? url.href : undefined;
}
