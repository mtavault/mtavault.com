<script lang="ts" setup>
import { useContactLink } from '~/composables/useContactLink';
import { useUserSession } from '~/composables/useUserSession';
import { rulesLink } from '~/utils/links';
import { getSanctionAreas, getSanctionReason, getSanctionTitle, sanctionLevels, type Sanction } from '~/utils/sanction';

const { $api } = useNuxtApp();
const { user, load } = useUserSession();
const contact = useContactLink();
const toast = useToast();

const sanctions = computed(() => user.value?.sanctions ?? []);
const confirmingId = ref<string>();

const confirm = async ({ id }: Sanction) => {
  confirmingId.value = id;

  try {
    await $api(`/auth/me/warning/${id}`, { method: 'PATCH' });
  } catch (err: any) {
    toast.add({ title: 'Could not confirm the warning', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  // Also after an error, in case it was withdrawn in the meantime
  await load();
  confirmingId.value = undefined;
};
</script>
<template>
  <section v-if="sanctions.length" aria-label="Notices about your account" class="flex flex-col gap-3">
    <UAlert
      v-for="sanction in sanctions"
      :key="sanction.id"
      :icon="sanctionLevels[sanction.level].icon"
      :color="sanctionLevels[sanction.level].color"
      variant="soft"
      :title="getSanctionTitle(sanction)"
    >
      <template #description>
        <div class="flex flex-col gap-2">
          <p v-if="sanction.level === 'suspension'">You can still browse and download, but not upload, comment, like, report or vote.</p>
          <p v-if="sanction.areas.length">Not available: {{ getSanctionAreas(sanction) }}</p>

          <p v-if="sanction.reason !== 'other'">Reason: {{ getSanctionReason(sanction) }}</p>
          <p v-if="sanction.message" class="wrap-anywhere whitespace-pre-line">{{ sanction.message }}</p>

          <p>
            Please read the <ULink raw :to="rulesLink.to" class="underline underline-offset-4">rules</ULink>. If you believe this is a mistake, please contact us:
            <ULink raw :to="contact.to" :target="contact.target" class="underline underline-offset-4">{{ contact.label }}</ULink>
          </p>

          <UButton v-if="sanction.level === 'warning'" label="I have read this" color="neutral" class="self-start" :loading="confirmingId === sanction.id" @click="confirm(sanction)" />
        </div>
      </template>
    </UAlert>
  </section>
</template>
