<script lang="ts" setup>
const { preferences, categoryMeta, updatePreferences, acceptAll, denyAll, hasUserMadeChoice, isConsentExpired, consentTimestamp } = useCookieConsent();

const _preferences = ref(JSON.parse(JSON.stringify(preferences.value)));
const isOpen = useState('cookie-modal', () => false);
function savePreferences() {
  updatePreferences(_preferences.value);
  isOpen.value = false;
}
</script>
<template>
  <div class="fixed bottom-5 left-0 right-0 z-501 flex justify-center pointer-events-none">
    <UPageCard class="w-full md:w-auto md:max-w-[36em] pointer-events-auto bg-(--surface-solid) ring-accented shadow-xl shadow-black/50" variant="solid" title="🍪 Cookies" v-if="isConsentExpired || !hasUserMadeChoice">
      <template #description>
        <p class="text-sm text-muted">
          We use essential cookies to keep mtavault running and, if you agree, analytics cookies to make it better. You can change your choice at any time under "Manage Cookies" at the bottom of the page.
        </p>
      </template>
      <template #footer>
        <div class="flex gap-4 items-center">
          <UButton label="Accept All" @click="acceptAll" />
          <UButton label="Reject All" @click="denyAll" />
          <UButton label="Customize" class="ml-auto" color="neutral" @click="isOpen = true" />
        </div>
      </template>
    </UPageCard>
  </div>

  <UModal title="🍪 Cookie Preferences" v-model:open="isOpen">
    <template #body>
      <div v-for="(meta, key) in categoryMeta" :key="key" class="mb-4 flex items-center justify-between">
        <div>
          <p class="font-medium">
            {{ meta.label }}
          </p>
          <p class="text-sm text-gray-500 dark:text-gray-400">
            {{ meta.description }}
          </p>
        </div>
        <USwitch v-model="_preferences[key]" :disabled="meta.required" size="lg" />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-between items-center flex-1 gap-4">
        <UButton color="neutral" variant="ghost" label="Cancel" @click="isOpen = false" size="xl" />
        <UButton variant="solid" label="Save" size="xl" @click="savePreferences" />
      </div>
    </template>
  </UModal>
</template>
