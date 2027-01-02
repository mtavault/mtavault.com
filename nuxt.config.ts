import * as fas from '@fortawesome/pro-solid-svg-icons';
import * as fab from '@fortawesome/free-brands-svg-icons';
import tailwindcss from '@tailwindcss/vite';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['nuxt-simple-cookie-consent', '@nuxt/eslint', '@nuxt/image', '@nuxt/ui', '@nuxtjs/seo', '@vueuse/nuxt', 'motion-v/nuxt'],

  routeRules: {
    '/': {
      // prerender: true,
      // swr: true,
    },
    '/img/**': {
      headers: { 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' },
    },
    '/login': {
      ssr: false,
    },
    '/studio/connections/github': {
      ssr: false,
    },
  },

  fonts: {
    families: [
      { name: 'Noto Sans', provider: 'google' },
      { name: 'Noto Sans Mono', provider: 'google' },
    ],
  },

  cookieConsent: {
    expiresInDays: 180,
    consentVersion: '1.1.0',
    cookieName: 'mtavault-cc',
    gtmConsentMapping: {
      analytics: 'analytics_storage',
      ads: 'ad_storage',
      personalization: 'personalization_storage',
    },
    categories: {
      essentials: {
        label: 'Essentials',
        description: 'These cookies are essential for the proper functioning of our services and cannot be disabled.',
        required: true,
      },
      analytics: {
        label: 'Analytics',
        description: 'Used to improve website performance.',
        required: false,
      },
      youtube: {
        label: 'YouTube videos',
        description: 'Loads videos from YouTube without asking each time. This shares data with Google.',
        required: false,
      },
    },
    scripts: [
      {
        id: 'ga',
        src: 'https://www.googletagmanager.com/gtag/js?id=G-0MD65BGBFF',
        customContent: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-0MD65BGBFF');
          `,
        categories: ['analytics'],
      },
    ],
  },

  runtimeConfig: {
    public: {
      GIT_COMMIT: 'none',
      GIT_BRANCH: 'dev',
      GIT_DATE: '0000-01-01 00:00:00 +0000',

      discordClientID: '',
      api: '',
      cdn: '',

      // Set in the .env file as NUXT_PUBLIC_LEGAL_NAME and so on. This repository is public, so no address in here.
      legal: {
        name: '',
        street: '',
        city: '',
        country: '',
        email: '',
        host: '',
        authority: '',
        logDays: '',
        analyticsMonths: '',
        updatedAt: '',
      },
    },
    api: '',
  },

  robots: {
    blockNonSeoBots: true,
    disallow: [
      // Opening these counts a download or a view
      '/api/resource/*/download',
      '/api/resource/*/view',
      // There are endless combinations of filters, and the sitemap already has every upload
      '/search?',
    ],
    // The ones in the navigation, without other filters
    allow: ['/search?variant=map$', '/search?variant=model$', '/search?variant=resource$'],
  },

  seo: {
    // Usernames can have capitals, and are not found without them
    canonicalLowercase: false,
  },

  sitemap: {
    exclude: ['/admin/**', '/studio/**', '/login'],
    sitemaps: {
      pages: { includeAppSources: true, sources: ['/api/__sitemap__/awards'] },
      uploads: { sources: ['/api/__sitemap__/uploads'] },
      users: { sources: ['/api/__sitemap__/users'] },
      objects: { sources: ['/api/__sitemap__/objects'] },
    },
  },

  app: {
    head: {
      // The design is only made for dark mode
      htmlAttrs: { class: 'dark' },
    },
  },

  ui: {
    // Would use the setting of the system otherwise
    colorMode: false,
  },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
    // Only used in a worker, where the development server finds it late and then reloads the page. Everything typed would be lost.
    optimizeDeps: { include: ['wasmoon'] },
  },

  icon: {
    class: 'fa-fw',
    // The default is below /api, which is the other server on the live website
    localApiEndpoint: '/_nuxt_icon',
    serverBundle: {
      externalizeIconsJson: true,
    },
    clientBundle: {
      // Icons outside of the bundle are loaded one by one, and stay empty until the next reload if that fails once.
      // Many are only named in .ts files, which are not part of the default.
      scan: { globInclude: ['**/*.{vue,ts}'] },
      includeCustomCollections: false,
      icons: ['fas:chevron-down', 'fas:check'],
    },

    mode: 'svg',
    customCollections: [
      {
        prefix: 'fas',
        icons: convertFaToIconify(fas),
      },
      {
        prefix: 'fab',
        icons: convertFaToIconify(fab),
      },
    ],
  },

  image: {
    providers: {
      cdn: {
        name: 'cdn',
        provider: './providers/mv-cdn.ts',
      },
    },
  },

  nitro: {
    preset: 'bun',
  },

  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
});

function convertFaToIconify(faPackage: Record<string, any>) {
  const icons: Record<string, any> = {};

  for (const key in faPackage) {
    const icon = faPackage[key];
    if (icon && icon.iconName && icon.icon) {
      const [width, height, , , svgPathData] = icon.icon;
      icons[icon.iconName] = {
        body: Array.isArray(svgPathData) ? svgPathData.map((d: string) => `<path fill="currentColor" d="${d}"/>`).join('') : `<path fill="currentColor" d="${svgPathData}"/>`,
        width,
        height,
      };
    }
  }
  return icons;
}
