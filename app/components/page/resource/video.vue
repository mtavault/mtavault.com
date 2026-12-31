<script lang="ts" setup>
import { useYoutubeConsent } from '~/composables/useYoutubeConsent';

defineProps<{ resourceId: string; videoId: string }>();

const { preferences, isAllowed, allow, hasUserMadeChoice } = useYoutubeConsent();
const isCookieModalOpen = useState('cookie-modal', () => false);
const isStarted = ref(false);
const isAlwaysAllowed = ref(false);

const play = () => {
  isStarted.value = true;
  if (isAlwaysAllowed.value) allow();
};

// Turning it off in the cookie settings also removes a video that was already started
watch(preferences, () => {
  if (isAllowed.value) return;

  isStarted.value = false;
  isAlwaysAllowed.value = false;
});
</script>
<template>
  <!-- The key replaces the player when the video was changed -->
  <PageResourceYoutube v-if="isAllowed || isStarted" :id="videoId" :key="videoId" :autoplay="isStarted" class="aspect-video w-full rounded-lg" />

  <!-- Nothing is loaded from YouTube until the visitor agrees -->
  <div v-else class="relative size-full overflow-hidden rounded-lg">
    <PageResourceMediaVideoImage :resource-id="resourceId" :width="1280" />

    <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 p-4 text-center text-white">
      <UButton label="Play video" icon="fas:play" variant="solid" size="lg" @click="play" />
      <p class="max-w-md text-xs text-balance sm:text-sm">
        This video is hosted on YouTube. By playing it, you consent to your data, including your IP address, being transferred to Google. You can adjust your preferences under
        <button type="button" class="font-medium underline underline-offset-2 transition-opacity hover:opacity-80" @click="isCookieModalOpen = true">Manage cookies</button>.
      </p>
      <!-- Before that, the cookie banner already asks for it -->
      <UCheckbox v-if="hasUserMadeChoice" v-model="isAlwaysAllowed" label="Always load YouTube videos" :ui="{ label: 'text-white' }" />
    </div>
  </div>
</template>
