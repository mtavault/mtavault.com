<script lang="ts" setup>
const CDN_URL = 'https://mvcd.net';

/** Real uploads, so everyone sees what they get */
const customExample = { id: '6b300d74eded138c24d7d02e', thumbnail: 'ad66d8c0-8db7-40c6-be59-3813a6bec551-1600x900.webp' };
const videoExample = { id: '6afc873e80489aafc6c8f181' };
const userExample = '6ae5f429dc2445e4db812c2d';
</script>
<template>
  <section id="images" class="flex scroll-mt-32 flex-col gap-5 lg:scroll-mt-24" aria-label="Images">
    <PageDiscoverSectionHeader icon="fas:image" title="Images" />
    <p class="max-w-3xl text-toned">Responses don’t include image URLs, but you can build them yourself from the ids you get. There are four kinds:</p>

    <ul class="grid gap-3 md:grid-cols-3">
      <PageDocsImageCard title="Custom thumbnail" text="If the upload has a `thumbnail`." :url="`${CDN_URL}/{id}/content/{thumbnail}`">
        <ResourceThumbnail :resource="customExample" width="600" alt="" class="size-full object-cover" />
      </PageDocsImageCard>
      <PageDocsImageCard title="YouTube thumbnail" text="If `thumbnail` is `null`." :url="`${CDN_URL}/{id}/images/yt-thumbnail.webp`">
        <ResourceThumbnail :resource="videoExample" width="600" alt="" class="size-full object-cover" />
      </PageDocsImageCard>
      <PageDocsImageCard title="YouTube preview" text="If the upload has a `videoID`" :url="`${CDN_URL}/{id}/images/yt-preview.mp4`">
        <ResourcePreview :id="videoExample.id" width="600" alt="" class="size-full object-cover" />
      </PageDocsImageCard>
      <PageDocsImageCard title="User avatar" text="For users, and for authors with a `userId`." :url="`${CDN_URL}/.avatars/{userId}.webp`">
        <AppAvatar :user-id="userExample" :width="200" class="size-24 text-4xl ring-4 ring-default" />
      </PageDocsImageCard>
    </ul>
  </section>
</template>
