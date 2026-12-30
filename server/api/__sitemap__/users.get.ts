export default defineSitemapEventHandler(async () => {
  const users = await fetchApi<{ username: string }[]>('/sitemap/users');

  // Old usernames can have spaces, which the sitemap would encode a second time
  return users.map(({ username }) => ({ loc: `/users/${encodeURIComponent(username)}`, _encoded: true }));
});
