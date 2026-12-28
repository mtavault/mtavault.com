import { difficultyColors, difficultyLabels } from '~/utils/resource';

type MapLink = { label: string; to: { path: string; query: Record<string, string> }; exactQuery: true; icon?: string; dot?: string };

// All of them open the same page, only the query shows which one is active
const toMapLink = (label: string, query: Record<string, string> = {}): MapLink => ({ label, to: { path: '/search', query: { variant: 'map', ...query } }, exactQuery: true });

const sortLinks: MapLink[] = [
  { ...toMapLink('Latest'), icon: 'fas:clock' },
  { ...toMapLink('Popular this month', { sortBy: 'popular-month' }), icon: 'fas:fire' },
  { ...toMapLink('Most popular', { sortBy: 'popular' }), icon: 'fas:trophy' },
];

const difficultyLinks = (Object.keys(difficultyLabels) as (keyof typeof difficultyLabels)[]).map((value) => ({
  ...toMapLink(difficultyLabels[value], { difficulty: value }),
  dot: difficultyColors[value].dot,
}));

/** Shortcuts to the maps for the main menu */
export function useMapMenu() {
  const { $api } = useNuxtApp();

  // Slow to count and only visible once the menu is open, so no page has to wait for it
  const { data: themes } = useLazyAsyncData('menu-themes', () => $api<{ tag: string }[]>('/discover/themes'), { server: false });

  return computed(() => {
    const groups = [
      { label: 'Browse', icon: 'fas:map', links: sortLinks },
      { label: 'Difficulty', icon: 'fas:dial', links: difficultyLinks },
      { label: 'Theme', icon: 'fas:palette', links: (themes.value ?? []).map(({ tag }) => toMapLink(tag, { tags: tag })) },
    ];

    return groups.filter((group) => group.links.length);
  });
}
