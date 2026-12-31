<script lang="ts" setup>
/** Real ones, so everyone sees what they get */
const uploadExample = { id: '6afc873e80489aafc6c8f181', thumbnailUrl: '/6afc873e80489aafc6c8f181/images/yt-thumbnail.webp' };
const avatarExample = '/.avatars/6ae5f429dc2445e4db812c2d.webp';
const objectExample = 3458;

const notes = [
  {
    icon: 'fas:expand',
    title: 'Select a size',
    text: 'Add `?width=450`, `?height=200` or both to the URL. If it already has a `?`, use `&width=450`. With both, the image is cropped to fit. Images are never enlarged beyond their original size.',
  },
  { icon: 'fas:file-image', title: 'Always WebP', text: '`dxCreateTexture` cannot load WebP. In MTA, show the images in a browser element instead.' },
  { icon: 'fas:image-slash', title: 'Provide a fallback', text: 'Not every entry has a picture. In that case, the field is `null`, which is `nil` in Lua.' },
];
</script>
<template>
  <section id="images" class="flex scroll-mt-32 flex-col gap-5 lg:scroll-mt-24" aria-label="Images">
    <PageDiscoverSectionHeader icon="fas:image" title="Images" />
    <p class="max-w-3xl text-toned">Responses contain complete image URLs in the following fields:</p>

    <ul class="grid gap-3 md:grid-cols-3">
      <PageDocsImageCard
        title="Uploads"
        field="thumbnailUrl"
        text="The custom thumbnail, or the one from YouTube. If there is a video, a short clip is included: `previewUrl` as MP4 and `previewUrlAlt` as animated WebP. For a single upload, the gallery is available in `galleryUrls`."
      >
        <ResourceThumbnail :resource="uploadExample" width="600" alt="" class="size-full object-cover" />
      </PageDocsImageCard>
      <PageDocsImageCard title="Users and authors" field="avatarUrl" text="Their Discord avatar.">
        <AppAvatar :src="avatarExample" :width="200" class="size-24 text-4xl ring-4 ring-default" />
      </PageDocsImageCard>
      <PageDocsImageCard title="Objects" field="imageUrl" text="A picture of the object from the game.">
        <NuxtImg :src="`/.objects/${objectExample}.webp`" provider="cdn" width="600" loading="lazy" alt="" class="size-full object-cover" />
      </PageDocsImageCard>
    </ul>

    <ul class="grid gap-x-8 gap-y-5 pt-2 md:grid-cols-3">
      <li v-for="{ icon, title, text } in notes" :key="title" class="flex gap-3">
        <UIcon :name="icon" class="mt-1 size-4 shrink-0 text-primary" />
        <div class="flex min-w-0 flex-col gap-1">
          <h3 class="text-base! font-semibold text-highlighted">{{ title }}</h3>
          <PageDocsText :text="text" class="text-sm text-toned" />
        </div>
      </li>
    </ul>
  </section>
</template>
