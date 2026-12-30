export default defineSitemapEventHandler(async () => {
  const objects = await fetchApi<{ id: number }[]>('/sitemap/objects');

  return objects.map(({ id }) => ({ loc: `/objects/${id}` }));
});
