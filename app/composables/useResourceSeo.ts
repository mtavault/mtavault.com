import { getThumbnailPath } from '~/utils/thumbnail';

export const useResourceSeo = (resource: any, label: string) => {
  const img = useImage();

  const getImage = () => {
    if (resource.thumbnail) return img(getThumbnailPath(resource), {}, { provider: 'cdn' });
    if (resource.videoID) return img(`/${resource.id}/images/yt-preview.webp`, {}, { provider: 'cdn' });
  };

  const seo = {
    title: resource.name,
    description: resource.description || `by ${new Intl.ListFormat('en', { style: 'short' }).format(resource.authors.map((x) => x.name))}`,
    image: getImage(),
    video: resource.videoID ? `https://www.youtube.com/embed/${resource.videoID}` : undefined,
  };

  useSeoMeta({
    ogSiteName: `mtavault.com » ${label}`,
    title: seo.title,
    ogTitle: seo.title,
    twitterTitle: seo.title,

    description: seo.description,
    ogDescription: seo.description,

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
