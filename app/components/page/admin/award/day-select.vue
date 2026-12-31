<script lang="ts" setup>
import { getMonthName } from '~/utils/award';

/** Later in the year, it would look like the vote is on the current one */
const LAST_MONTH = 6;

/** Like "01-15" */
const day = defineModel<string>({ required: true });

const months = Array.from({ length: LAST_MONTH }, (_, index) => ({ value: index + 1, label: getMonthName(index + 1) }));

// Not a leap year, so February 29 can't be selected
const countDays = (month: number) => new Date(Date.UTC(2001, month, 0)).getUTCDate();

const month = computed(() => Number(day.value.slice(0, 2)));
const date = computed(() => Number(day.value.slice(3)));
const dates = computed(() => Array.from({ length: countDays(month.value) }, (_, index) => index + 1));

const select = (newMonth: number, newDate: number) => {
  day.value = [newMonth, Math.min(newDate, countDays(newMonth))].map((part) => String(part).padStart(2, '0')).join('-');
};
</script>
<template>
  <div class="flex gap-2">
    <USelect :model-value="month" :items="months" size="lg" aria-label="Month" class="w-40" :ui="{ content: 'z-502' }" @update:model-value="select($event, date)" />
    <USelect :model-value="date" :items="dates" size="lg" aria-label="Day" class="w-24" :ui="{ content: 'z-502' }" @update:model-value="select(month, $event)" />
  </div>
</template>
