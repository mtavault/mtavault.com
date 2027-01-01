<script lang="ts" setup>
import { useLegalDetails } from '~/composables/useLegalDetails';
import { communityLinks } from '~/utils/links';

const { email } = useLegalDetails();

const rules = [
  {
    icon: 'fas:user-check',
    title: 'Rights and permission',
    text: 'You may only upload your own work, or work that you have permission to publish. If it is based on the work of others, you must obtain their permission before uploading it.',
  },
  {
    icon: 'fas:music',
    title: 'Music',
    text: 'Music is protected by copyright as well. You may only include songs that you have permission to share, for example through a license. Buying or downloading a song is not sufficient.',
  },
  { icon: 'fas:users', title: 'Attribution', text: 'All authors must be credited, including the authors of any original work.' },
  { icon: 'fas:gamepad', title: 'Game files', text: 'Uploads must not contain unmodified files from Grand Theft Auto or any content taken from other games.' },
  { icon: 'fas:bug', title: 'Harmful code', text: 'Uploads must not contain backdoors, hidden code or anything else that is intended to harm servers or players.' },
  { icon: 'fas:ban', title: 'Prohibited content', text: 'Hateful or sexual content is not permitted, neither in the files nor on the page of an upload.' },
];

const noticeDetails = [
  'a link to the upload',
  'a description of the work concerned, if possible with a link to the original',
  'your name and contact details',
  'if you act on behalf of someone else, a statement that you are authorized to do so',
];

const discordLink = communityLinks.find(({ label }) => label === 'Discord')!;
const contact = email ? { label: email, to: `mailto:${email}`, icon: 'fas:envelope' } : { label: 'Contact us on Discord', to: discordLink.to, icon: discordLink.icon, target: discordLink.target };

const description = 'The rules for uploads to mtavault, and how to request the removal of work that was published without permission.';

useSeoMeta({ title: 'Upload Rules', ogTitle: 'Upload Rules', description, ogDescription: description });
</script>
<template>
  <AppBackdrop />
  <UContainer class="max-w-3xl">
    <div class="flex flex-col gap-10 py-8">
      <header class="flex flex-col gap-2">
        <h1 class="text-3xl! font-bold text-highlighted sm:text-4xl!">Upload Rules</h1>
        <p class="text-lg text-toned">These rules apply to all uploads on mtavault. Uploads that violate them may be removed.</p>
      </header>

      <ul class="flex flex-col gap-6">
        <li v-for="{ icon, title, text } in rules" :key="title" class="flex gap-4">
          <UIcon :name="icon" class="mt-1 size-5 shrink-0 text-primary" />
          <div class="flex flex-col gap-1">
            <h2 class="text-base! font-semibold text-highlighted">{{ title }}</h2>
            <p class="text-toned">{{ text }}</p>
          </div>
        </li>
      </ul>

      <UPageCard id="removal" class="scroll-mt-32">
        <AppCardHeader icon="fas:copyright" title="Requesting a Removal" />
        <div class="flex flex-col gap-4 text-toned">
          <p>
            If your work was published on mtavault without your permission, you can request its removal. We review every request. If you have an account, you can also use the report button on the page
            of the upload.
          </p>
          <div>
            <p>Requests can be submitted without an account and should include:</p>
            <ul class="mt-2 list-disc pl-5">
              <li v-for="detail in noticeDetails" :key="detail">{{ detail }}</li>
            </ul>
          </div>
          <UButton v-bind="contact" color="neutral" size="lg" class="self-start" />
        </div>
      </UPageCard>
    </div>
  </UContainer>
</template>
