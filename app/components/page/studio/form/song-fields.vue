<script lang="ts" setup>
import { MAX_SONG_TEXT_LENGTH, type SongForm } from '~/utils/resource-form';

const props = defineProps<{ isNew?: boolean }>();

const song = defineModel<SongForm>({ required: true });

// Stays while someone is typing, the fields would move otherwise
const wasDetected = !song.value.isConfirmed;
const note = computed(() => {
  if (props.isNew) return wasDetected ? 'This song was detected automatically. Please check the details.' : undefined;

  return song.value.isConfirmed ? undefined : 'This song was detected automatically. Please confirm or correct the details.';
});
</script>
<template>
  <div class="flex flex-col gap-3">
    <div class="grid gap-6 sm:grid-cols-2">
      <UFormField label="Song" name="song.title">
        <UInput v-model="song.title" icon="fas:music" :maxlength="MAX_SONG_TEXT_LENGTH" size="lg" class="w-full" />
      </UFormField>

      <UFormField label="Artist" name="song.artist">
        <UInput v-model="song.artist" :maxlength="MAX_SONG_TEXT_LENGTH" size="lg" class="w-full" />
      </UFormField>
    </div>

    <div v-if="note" class="flex flex-wrap items-center gap-3 text-sm text-muted">
      <p>{{ note }}</p>
      <!-- New uploads are confirmed when they are submitted -->
      <UButton v-if="!isNew" label="Confirm" icon="fas:check" color="neutral" size="xs" @click="song.isConfirmed = true" />
    </div>
  </div>
</template>
