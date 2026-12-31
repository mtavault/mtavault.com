import type { RouteLocationRaw } from 'vue-router';

/** Search engines show the path to a page instead of its address. The links are the pages above it, from the top. */
export const useBreadcrumbs = (links: { label: string; to: RouteLocationRaw }[], current: string) => {
  const router = useRouter();
  const parents = links.map(({ label, to }) => ({ name: label, item: router.resolve(to).href }));

  // The last one is the page itself and needs no link
  useSchemaOrg([defineBreadcrumb({ itemListElement: [...parents, { name: current }] })]);
};
