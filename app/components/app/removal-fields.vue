<script lang="ts" setup>
import { MAX_REMOVAL_NOTE_LENGTH, removalReasons, type RemovalForm } from '~/utils/removal';

const removal = defineModel<RemovalForm>({ required: true });

const items = Object.entries(removalReasons).map(([value, { label, hint }]) => ({ value, label, description: hint }));
</script>
<template>
  <div class="flex flex-col gap-6">
    <URadioGroup v-model="removal.reason" :items="items" legend="Reason" size="lg" />

    <UFormField
      label="Note"
      :hint="`${removal.note.length} / ${MAX_REMOVAL_NOTE_LENGTH}`"
      help="Optional, only visible to administrators. If someone requested the removal, please enter who it was and when."
    >
      <UTextarea v-model="removal.note" :maxlength="MAX_REMOVAL_NOTE_LENGTH" :rows="2" autoresize size="lg" class="w-full" />
    </UFormField>
  </div>
</template>
