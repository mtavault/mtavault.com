<script lang="ts" setup>
import { useContactLink } from '~/composables/useContactLink';

const contact = useContactLink();

const uploadRules = [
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

const conductRules = [
  { icon: 'fas:handshake', title: 'Respect', text: 'Insults, threats, discrimination and the harassment of others are not permitted.' },
  { icon: 'fas:comments', title: 'Comments', text: 'Comments must relate to the upload. Hateful or sexual content, and links to it, are not permitted.' },
  { icon: 'fas:bullhorn', title: 'Spam', text: 'Advertising and repeatedly posting the same content are not permitted.' },
  { icon: 'fas:flag', title: 'Reports and votes', text: 'Reports must be truthful. Votes must not be manipulated, for example with additional accounts.' },
  { icon: 'fas:user-lock', title: 'Additional accounts', text: 'A restriction or suspension must not be bypassed with another account.' },
];

const measures = ['a warning that has to be confirmed', 'a restriction of single functions, such as commenting or uploading', 'a temporary or permanent suspension of the account'];

const sections = [
  { id: 'uploads', title: 'Uploads', text: 'These rules apply to all files and to the pages of uploads.', rules: uploadRules },
  { id: 'conduct', title: 'Conduct', text: 'These rules apply to comments, reports, votes and everything else you do on mtavault.', rules: conductRules },
];

const description = 'The rules for uploads and conduct on mtavault, and how to request the removal of work that was published without permission.';

useSeoMeta({ title: 'Rules', ogTitle: 'Rules', description, ogDescription: description });
</script>
<template>
  <AppBackdrop />
  <UContainer class="max-w-3xl">
    <div class="flex flex-col gap-10 py-8">
      <header class="flex flex-col gap-2">
        <h1 class="text-3xl! font-bold text-highlighted sm:text-4xl!">Rules</h1>
        <p class="text-lg text-toned">These rules apply to everyone who uses mtavault.</p>
      </header>

      <section v-for="{ id, title, text, rules } in sections" :id="id" :key="id" class="flex scroll-mt-32 flex-col gap-6">
        <div class="flex flex-col gap-1">
          <h2 class="text-2xl! font-bold text-highlighted">{{ title }}</h2>
          <p class="text-toned">{{ text }}</p>
        </div>

        <ul class="flex flex-col gap-6">
          <li v-for="rule in rules" :key="rule.title" class="flex gap-4">
            <UIcon :name="rule.icon" class="mt-1 size-5 shrink-0 text-primary" />
            <div class="flex flex-col gap-1">
              <h3 class="text-base! font-semibold text-highlighted">{{ rule.title }}</h3>
              <p class="text-toned">{{ rule.text }}</p>
            </div>
          </li>
        </ul>
      </section>

      <UPageCard id="violations" class="scroll-mt-32">
        <AppCardHeader icon="fas:gavel" title="Violations of the Rules" />
        <div class="flex flex-col gap-4 text-toned">
          <p>Uploads and comments that violate the rules may be removed. Depending on how serious the violation is and whether it was repeated, the account may also receive:</p>
          <ul class="list-disc pl-5">
            <li v-for="measure in measures" :key="measure">{{ measure }}</li>
          </ul>
          <p>The reason and the duration are shown after logging in. If you believe that a decision is a mistake, you can contact us and it will be reviewed.</p>
        </div>
      </UPageCard>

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
