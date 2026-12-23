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
  <div class="fixed bottom-5 md:left-5 z-500 p-4">
    <UPageCard class="w-full md:w-auto md:max-w-[36em]" variant="solid" title="🍪 cookies" v-if="isConsentExpired || !hasUserMadeChoice">
      <template #description>
        <div class="text-sm">
          <span>foxx.gg utilizes cookies to enable essential site functionality and analytics.</span>
          <span> you may change your settings at and time or accept the default settings.</span>
          <span> you may close this banner to continue with only essential cookies.</span>
        </div>
      </template>
      <template #footer>
        <div class="flex gap-4 items-center">
          <UButton label="accept all" @click="acceptAll" />
          <UButton label="reject all" @click="denyAll" />
          <UButton label="customize" class="ml-auto" color="neutral" @click="isOpen = true" />
        </div>
      </template>
    </UPageCard>
  </div>

  <UModal title="🍪 cookie preferences" v-model:open="isOpen">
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
        <UButton color="neutral" variant="outline" label="cancel" @click="isOpen = false" size="xl" />
        <UButton variant="outline" label="save" size="xl" @click="savePreferences" />
      </div>
    </template>
  </UModal>
</template>
