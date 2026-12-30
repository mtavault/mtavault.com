<script lang="ts" setup>
type Announcement = { id: string; text: string; url: string | null };

const { $api } = useNuxtApp();
const { data: announcement } = useAsyncData('announcement', async () => (await $api<{ announcement: Announcement | null }>('/settings/announcement')).announcement);

const isExternal = computed(() => !!announcement.value?.url?.startsWith('https://'));
</script>
<template>
  <!-- Stays closed for everyone who closed it, until there is another one -->
  <UBanner
    v-if="announcement"
    :id="announcement.id"
    :key="announcement.id"
    icon="fas:bullhorn"
    :title="announcement.text"
    :to="announcement.url ?? undefined"
    :target="isExternal ? '_blank' : undefined"
    close
    :ui="{
      container: 'h-auto min-h-12 py-2',
      icon: 'size-4 text-white',
      title: 'whitespace-normal wrap-anywhere text-white',
      close: 'relative text-white hover:bg-white/15 focus-visible:bg-white/15',
    }"
  />
</template>
