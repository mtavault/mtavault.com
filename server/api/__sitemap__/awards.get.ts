export default defineSitemapEventHandler(async () => {
  const awards = await fetchApi<{ slug: string }[]>('/sitemap/awards');

  return awards.map(({ slug }) => ({ loc: `/awards/${slug}` }));
});
