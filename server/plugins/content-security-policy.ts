import { createHash, randomBytes } from 'node:crypto';

/** Nuxt Image adds this to every image, to notice errors before the page is interactive */
const IMAGE_ERROR_HANDLER = "this.setAttribute('data-error', 1)";

/** Only loaded after the visitor has agreed, like the analytics. Without a protocol, as it uses the one of the page. */
const YOUTUBE = ['www.youtube.com', 'www.youtube-nocookie.com'];
const ANALYTICS = ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com'];

const getHash = (text: string) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

/** The address of a server without the path. Relative ones are this website. */
const getOrigin = (url: string) => (URL.canParse(url) ? [new URL(url).origin] : []);

/** What a page may load. If someone ever got their own script into a page, browsers would refuse to run it. */
const createPolicy = () => {
  const { api, cdn, cookieConsent } = useRuntimeConfig().public;
  const files = getOrigin(cdn);

  // The cookie banner adds these without the nonce
  const consentScripts = (cookieConsent as { scripts?: { customContent?: string }[] }).scripts ?? [];
  const inlineHashes = consentScripts.flatMap(({ customContent }) => (customContent ? [getHash(customContent)] : []));

  const sources = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-hashes'", getHash(IMAGE_ERROR_HANDLER), ...inlineHashes, 'www.youtube.com', 'https://www.googletagmanager.com'],
    // Many components set their position or color directly on the element
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', ...files, 'https://i.ytimg.com', ...ANALYTICS],
    'media-src': ["'self'", 'blob:', ...files],
    'font-src': ["'self'", 'data:'],
    'connect-src': ["'self'", 'blob:', 'data:', ...getOrigin(api), ...files, ...ANALYTICS],
    // Downloads start in a hidden frame
    'frame-src': [...files, ...YOUTUBE],
    'worker-src': ["'self'", 'blob:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'self'"],
  };

  return (nonce: string) =>
    Object.entries(sources)
      .map(([name, values]) => [name, ...values, ...(name === 'script-src' ? [`'nonce-${nonce}'`] : [])].join(' '))
      .join('; ');
};

export default defineNitroPlugin((nitroApp) => {
  // The development server adds scripts of its own
  if (import.meta.dev) return;

  const getPolicy = createPolicy();

  nitroApp.hooks.hook('render:html', (html, { event }) => {
    // Different on every request, so nobody can guess it
    const nonce = randomBytes(16).toString('base64');
    const addNonce = (part: string) => part.replaceAll(/<script(?=[\s>])/g, `<script nonce="${nonce}"`);

    html.head = html.head.map(addNonce);
    html.bodyPrepend = html.bodyPrepend.map(addNonce);
    html.bodyAppend = html.bodyAppend.map(addNonce);
    // The page itself has the content of users, so scripts in there never get it. Modules add theirs as separate parts.
    html.body = html.body.map((part) => (part.startsWith('<script') ? part.replace('<script', `<script nonce="${nonce}"`) : part));

    setResponseHeader(event, 'Content-Security-Policy', getPolicy(nonce));
  });
});
