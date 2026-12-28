<script lang="ts" setup>
import type { DiscordChannel } from '~/utils/voting';

const channelId = defineModel<string | null>({ required: true });

const { $api } = useNuxtApp();
const { data: channels, error, pending } = useAsyncData('discord-channels', () => $api<DiscordChannel[]>('/discord/channels'), { server: false });

/** A select can't have an empty value */
const NONE = 'none';

const items = computed(() => {
  const list = (channels.value ?? []).map(({ id, name, group }) => ({ value: id, label: `#${name}`, description: group ?? undefined }));
  // Deleted on Discord, or the list couldn't be loaded
  const isUnknown = channelId.value && !pending.value && !list.some(({ value }) => value === channelId.value);

  return [{ value: NONE, label: 'Only on the website' }, ...(isUnknown ? [{ value: channelId.value!, label: 'Unknown channel' }] : []), ...list];
});

const selected = computed({
  get: () => channelId.value ?? NONE,
  set: (value) => (channelId.value = value === NONE ? null : value),
});

const help = computed(() => {
  if (error.value) return 'The channels could not be loaded from Discord. Please try again later.';

  if (channels.value && !channels.value.length) return 'No channels found. The bot has to be set up and on your Discord server.';

  return 'The bot tags everyone here when a vote opens and when you post the winners. It needs permission to post in this channel.';
});
</script>
<template>
  <UFormField label="Discord channel" :help="help">
    <USelectMenu
      v-model="selected"
      :items="items"
      value-key="value"
      :filter-fields="['label', 'description']"
      :search-input="{ placeholder: 'Search channel...' }"
      :loading="pending"
      icon="fab:discord"
      size="lg"
      class="w-full"
      :ui="{ content: 'z-502' }"
    />
  </UFormField>
</template>
