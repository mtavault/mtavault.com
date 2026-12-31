<script lang="ts" setup>
import type { DiscordChannel } from '~/utils/voting';

const props = withDefaults(
  defineProps<{
    label?: string;
    /** For the option without a channel */
    noneLabel: string;
    /** What the bot does there */
    hint: string;
  }>(),
  { label: 'Discord channel' },
);

const channelId = defineModel<string | null>({ required: true });

const { $api } = useNuxtApp();
// A page can have several of these, which share one request
const { data: channels, error } = useAsyncData('discord-channels', () => $api<DiscordChannel[]>('/discord/channels'), { server: false, dedupe: 'defer' });

// Not `pending`, which is false on the server
const isLoading = computed(() => !channels.value && !error.value);

/** A select can't have an empty value */
const NONE = 'none';

const items = computed(() => {
  const list = (channels.value ?? []).map(({ id, name, group }) => ({ value: id, label: `#${name}`, description: group ?? undefined }));
  // Not loaded yet, or deleted on Discord
  const isUnknown = channelId.value && !list.some(({ value }) => value === channelId.value);

  return [{ value: NONE, label: props.noneLabel }, ...(isUnknown ? [{ value: channelId.value!, label: isLoading.value ? 'Loading...' : 'Unknown channel' }] : []), ...list];
});

const selected = computed({
  get: () => channelId.value ?? NONE,
  set: (value) => (channelId.value = value === NONE ? null : value),
});

const help = computed(() => {
  if (error.value) return 'The channels could not be loaded from Discord. Please try again later.';

  if (channels.value && !channels.value.length) return 'No channels found. Please ensure that the bot is configured and has been added to the Discord server.';

  return props.hint;
});
</script>
<template>
  <UFormField :label="label" :help="help">
    <USelectMenu
      v-model="selected"
      :items="items"
      value-key="value"
      :filter-fields="['label', 'description']"
      :search-input="{ placeholder: 'Search channel...' }"
      :loading="isLoading"
      icon="fab:discord"
      size="lg"
      class="w-full"
      :ui="{ content: 'z-502' }"
    />
  </UFormField>
</template>
