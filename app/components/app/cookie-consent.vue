<script lang="ts" setup>
const { preferences, categoryMeta, updatePreferences, acceptAll, denyAll, hasUserMadeChoice, isConsentExpired, consentTimestamp } = useCookieConsent();

const _preferences = ref({ ...preferences.value });
const isOpen = useState('cookie-modal', () => false);

// The choice can also change outside of this window
watch(isOpen, () => {
  _preferences.value = { ...preferences.value };
});

function savePreferences() {
  updatePreferences(_preferences.value);
  isOpen.value = false;
}
</script>
<template>
  <div class="fixed bottom-5 left-0 right-0 z-501 flex justify-center pointer-events-none">
    <UPageCard
      class="w-full md:w-auto md:max-w-[36em] pointer-events-auto bg-(--surface-solid) ring-accented shadow-xl shadow-black/50"
      variant="solid"
      title="Cookies"
      v-if="isConsentExpired || !hasUserMadeChoice"
    >
      <template #description>
        <p class="text-sm text-muted">
          We use essential cookies to operate mtavault. With your consent, we also use analytics cookies to improve the website and load videos from YouTube, which shares data with Google. You can
          change your choice at any time under "Manage cookies" at the bottom of the page.
        </p>
      </template>
      <template #footer>
        <div class="flex items-center gap-2">
          <UButton label="Accept all" variant="solid" @click="acceptAll" />
          <UButton label="Reject all" variant="solid" @click="denyAll" />
          <UButton label="Customize" class="ml-auto" color="neutral" @click="isOpen = true" />
        </div>
      </template>
    </UPageCard>
  </div>

  <UModal title="Cookie Preferences" v-model:open="isOpen" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
    <template #body>
      <div v-for="(meta, key) in categoryMeta" :key="key" class="mb-4 flex items-center justify-between">
        <div>
          <p class="font-medium text-highlighted">
            {{ meta.label }}
          </p>
          <p class="text-sm text-muted">
            {{ meta.description }}
          </p>
        </div>
        <USwitch v-model="_preferences[key]" :disabled="meta.required" size="lg" />
      </div>
    </template>

    <template #footer>
      <UButton label="Cancel" color="neutral" variant="ghost" @click="isOpen = false" />
      <UButton label="Save" variant="solid" @click="savePreferences" />
    </template>
  </UModal>
</template>
