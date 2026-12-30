import { useModelNames } from '~/composables/useModelNames';
import { getPreviewLine, getPreviewText } from '~/utils/link-preview';
import { getThumbnailPath } from '~/utils/thumbnail';

export const useResourceSeo = (resource: any, label: string) => {
  const img = useImage();

  const hasImage = resource.thumbnail || resource.videoID;

  const authorNames = resource.authors.flatMap((author: { name?: string }) => author.name ?? []);

  const modelIds: number[] = resource.type === 'model' ? [...new Set<number>((resource.variants ?? []).map((variant: { objectId: number }) => variant.objectId))] : [];
  const getModelName = useModelNames(`seo-${resource.id}`, modelIds);

  // The names are still loading at first
  const getModelNames = () => modelIds.flatMap((id) => getModelName(id) ?? []);

  const seo = {
    title: resource.name,
    description: resource.description || (authorNames.length ? `by ${new Intl.ListFormat('en', { style: 'short' }).format(authorNames)}` : undefined),
    image: hasImage ? img(getThumbnailPath(resource), {}, { provider: 'cdn' }) : undefined,
    video: resource.videoID ? `https://www.youtube.com/embed/${resource.videoID}` : undefined,
  };

  useSeoMeta({
    // Discord hides the description below a video
    ogSiteName: () => (seo.video ? getPreviewLine(resource, authorNames, getModelNames()) : `mtavault.com » ${label}`),
    title: seo.title,
    ogTitle: seo.title,
    twitterTitle: seo.title,

    description: seo.description,
    ogDescription: () => getPreviewText(resource, authorNames, getModelNames()),

    ogImage: seo.image,
    ogImageAlt: seo.title,

    articlePublishedTime: resource.createdAt,
    articleModifiedTime: resource.updatedAt,

    ogType: 'video.other',
    ogVideoSecureUrl: seo.video,
    ogVideoUrl: seo.video,
    ogVideo: seo.video,
    ogVideoWidth: 1280,
    ogVideoHeight: 720,
  });
};
