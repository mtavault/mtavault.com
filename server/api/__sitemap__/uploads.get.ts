import { typePaths, type VariantType } from '~/utils/resource';

type Upload = { type: VariantType; sfu: string; updatedAt?: string };

export default defineSitemapEventHandler(async () => {
  const uploads = await fetchApi<Upload[]>('/sitemap/uploads');

  return uploads.map(({ type, sfu, updatedAt }) => ({ loc: `/${typePaths[type]}/${sfu}`, lastmod: updatedAt }));
});
