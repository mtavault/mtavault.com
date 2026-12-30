import { typePlurals, gamemodeLabels, difficultyLabels } from '~/utils/resource';
import { useModelNames } from './useModelNames';

export const RESOURCE_PAGE_SIZE = 24;

const API_SORT = {
  latest: { sortBy: 'createdAt', sortOrder: 'desc' },
  oldest: { sortBy: 'createdAt', sortOrder: 'asc' },
  popular: { sortBy: 'views', sortOrder: 'desc' },
  'popular-day': { sortBy: 'trending', sortOrder: 'desc', period: 'day' },
  'popular-week': { sortBy: 'trending', sortOrder: 'desc', period: 'week' },
  'popular-month': { sortBy: 'trending', sortOrder: 'desc', period: 'month' },
  'popular-year': { sortBy: 'trending', sortOrder: 'desc', period: 'year' },
  name: { sortBy: 'name', sortOrder: 'asc' },
};

const FILTER_KEYS = ['variant', 'gamemode', 'difficulty', 'object', 'model', 'tags', 'author', 'exactAuthor', 'from', 'to', 'featured'];

/** These only exist for one type, so they can't be combined with the ones of another type */
const TYPE_FILTERS: Record<string, string> = { gamemode: 'map', difficulty: 'map', object: 'map', model: 'model' };

/** Filter state of the browse page. The URL is the only source of truth, so links and the back button just work. */
export function useResourceFilters(firstSort: MaybeRefOrGetter<string | undefined> = 'latest') {
  const route = useRoute();
  const router = useRouter();

  const values = (key: string) => [route.query[key] ?? []].flat().filter(Boolean).map(String);

  // Changing any filter goes back to the first page
  const setQuery = (patch: Record<string, any>) => router.push({ query: { ...route.query, page: undefined, ...patch } });

  const single = (key: string) =>
    computed<string>({
      get: () => values(key)[0] ?? '',
      set: (value) => setQuery({ [key]: value || undefined }),
    });
  const multiple = (key: string) =>
    computed<string[]>({
      get: () => values(key),
      set: (value) => setQuery({ [key]: value?.length ? value : undefined }),
    });
  const flag = (key: string) =>
    computed<boolean>({
      get: () => values(key)[0] === 'true',
      set: (value) => setQuery({ [key]: value ? 'true' : undefined }),
    });
  const number = (key: string, fallback: number) =>
    computed<number>({
      get: () => Math.max(1, parseInt(values(key)[0] ?? '') || fallback),
      set: (value) => setQuery({ [key]: value === fallback ? undefined : value }),
    });

  const search = single('search');
  /** Only for the studio and the admin area, visitors just see public uploads */
  const status = single('status');
  const variant = computed<string>({
    get: () => values('variant')[0] ?? '',
    set: (value) => {
      const otherFilters = Object.keys(TYPE_FILTERS).filter((key) => value && TYPE_FILTERS[key] !== value);
      setQuery({ ...Object.fromEntries(otherFilters.map((key) => [key, undefined])), variant: value || undefined });
    },
  });
  // Without a selected type, the first filter decides which other ones fit
  const filteredType = computed(() => variant.value || TYPE_FILTERS[Object.keys(TYPE_FILTERS).find((key) => values(key).length) ?? ''] || '');
  const typeFilter = (key: string) =>
    computed<string[]>({
      get: () => (filteredType.value === TYPE_FILTERS[key] ? values(key) : []),
      set: (value) => setQuery({ [key]: value?.length ? value : undefined }),
    });

  const gamemodes = typeFilter('gamemode');
  const difficulties = typeFilter('difficulty');
  /** Maps have to contain all of them */
  const objects = typeFilter('object');
  const models = typeFilter('model');
  const getModelName = useModelNames('filters', () => [...models.value, ...objects.value].map(Number));
  const tags = multiple('tags');
  // Links on author names ask for an exact match, typing a name also finds parts of it
  const exactAuthor = flag('exactAuthor');
  const author = computed<string>({
    get: () => values('author')[0] ?? '',
    set: (value) => setQuery({ author: value || undefined, exactAuthor: undefined }),
  });
  const from = single('from');
  const to = single('to');
  const featured = flag('featured');
  const page = number('page', 1);
  const limit = number('limit', RESOURCE_PAGE_SIZE);

  // Searches are ordered by relevance unless another order is picked
  const defaultSort = computed(() => (search.value ? 'relevance' : (toValue(firstSort) ?? 'latest')));
  const sort = computed<string>({
    get: () => values('sortBy')[0] || defaultSort.value,
    set: (value) => setQuery({ sortBy: value === defaultSort.value ? undefined : value }),
  });

  const apiQuery = computed(() => ({
    search: search.value || undefined,
    status: status.value || undefined,
    type: variant.value || undefined,
    gamemode: gamemodes.value,
    difficulty: difficulties.value,
    usedObject: objects.value,
    objectId: models.value,
    tags: tags.value,
    author: author.value || undefined,
    exactAuthor: exactAuthor.value || undefined,
    createdAfter: from.value ? `${from.value}-01-01` : undefined,
    createdBefore: to.value ? `${to.value}-12-31T23:59:59.999Z` : undefined,
    isFeatured: featured.value || undefined,
    ...API_SORT[sort.value as keyof typeof API_SORT],
    page: page.value,
    limit: limit.value,
  }));

  const without = (list: string[], value: string) => list.filter((entry) => entry !== value);

  const active = computed(() => {
    const chips: { key: string; label: string; remove: () => void }[] = [];
    const add = (key: string, label: string, remove: () => void) => chips.push({ key, label, remove });

    if (variant.value) add('variant', typePlurals[variant.value as keyof typeof typePlurals] ?? variant.value, () => (variant.value = ''));
    for (const g of gamemodes.value) add(`gamemode-${g}`, gamemodeLabels[g as keyof typeof gamemodeLabels] ?? g, () => (gamemodes.value = without(gamemodes.value, g)));
    for (const d of difficulties.value) add(`difficulty-${d}`, difficultyLabels[d as keyof typeof difficultyLabels] ?? d, () => (difficulties.value = without(difficulties.value, d)));
    for (const id of objects.value) add(`object-${id}`, `uses ${getModelName(Number(id)) ?? id}`, () => (objects.value = without(objects.value, id)));
    for (const id of models.value) add(`model-${id}`, `replaces ${getModelName(Number(id)) ?? id}`, () => (models.value = without(models.value, id)));
    for (const t of tags.value) add(`tag-${t}`, `#${t}`, () => (tags.value = without(tags.value, t)));
    if (author.value) add('author', `by ${author.value}`, () => (author.value = ''));
    if (from.value) add('from', `from ${from.value}`, () => (from.value = ''));
    if (to.value) add('to', `until ${to.value}`, () => (to.value = ''));
    if (featured.value) add('featured', 'Featured', () => (featured.value = false));
    return chips;
  });

  const reset = () => setQuery(Object.fromEntries(FILTER_KEYS.map((key) => [key, undefined])));

  return { search, status, variant, filteredType, gamemodes, difficulties, models, tags, author, from, to, featured, page, limit, sort, apiQuery, active, reset };
}
