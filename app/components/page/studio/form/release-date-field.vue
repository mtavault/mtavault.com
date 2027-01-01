<script lang="ts" setup>
import { formatDate } from '~/utils/format';
import { toDay } from '~/utils/resource-form';

const props = defineProps<{ /** When something in the zip was last changed */ fileDate?: string | null }>();

const date = defineModel<string>();

const today = toDay(new Date());

// Files that were packed again later tell nothing about the release
const suggestion = computed(() => (props.fileDate && (!date.value || props.fileDate < date.value) ? props.fileDate : undefined));
</script>
<template>
  <UFormField label="Release date" name="createdAt" required>
    <UInput v-model="date" type="date" :max="today" size="lg" class="w-full" />

    <template v-if="suggestion" #help>
      <span class="flex flex-wrap items-center gap-x-3 gap-y-2">
        The newest file in the zip is from {{ formatDate(suggestion) }}.
        <UButton label="Use this date" icon="fas:calendar-check" color="neutral" size="xs" @click="date = suggestion" />
      </span>
    </template>
  </UFormField>
</template>
