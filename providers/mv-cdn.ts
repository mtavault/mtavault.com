import { hasProtocol, joinURL } from 'ufo';
import { createOperationsGenerator, defineProvider } from '@nuxt/image/runtime';

const operationsGenerator = createOperationsGenerator();

export default defineProvider<{ baseURL?: string }>({
  getImage(src, { modifiers, baseURL }) {
    if (!baseURL) {
      baseURL = useRuntimeConfig().public.cdn as string;
    }

    // The API sends whole URLs, avatars already have a version in the query
    const url = hasProtocol(src) ? src : joinURL(baseURL, src);
    const operations = operationsGenerator(modifiers);
    if (!operations) return { url };

    return { url: url + (url.includes('?') ? '&' : '?') + operations };
  },
});
