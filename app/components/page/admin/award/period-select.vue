<script lang="ts" setup>
import { getCurrentPeriod, getMonthName } from '~/utils/award';

/** MTA: San Andreas had no maps before */
const FIRST_YEAR = 2005;

const props = defineProps<{ interval: 'month' | 'year' }>();

/** "2026-03" or "2026" */
const period = defineModel<string | null>({ required: true });

const [currentYear, currentMonth] = getCurrentPeriod('month').split('-').map(Number) as [number, number];

const year = ref(currentYear);
const month = ref(currentMonth);

const years = Array.from({ length: currentYear - FIRST_YEAR + 1 }, (_, index) => currentYear - index);
const months = computed(() => Array.from({ length: year.value === currentYear ? currentMonth : 12 }, (_, index) => ({ value: index + 1, label: getMonthName(index + 1) })));

watch(
  [year, month],
  () => {
    // Months that haven't started yet are not part of the list
    month.value = Math.min(month.value, months.value.length);
    period.value = props.interval === 'month' ? `${year.value}-${String(month.value).padStart(2, '0')}` : String(year.value);
  },
  { immediate: true },
);
</script>
<template>
  <div class="flex gap-2">
    <USelect v-if="interval === 'month'" v-model="month" :items="months" size="lg" aria-label="Month" class="w-40" />
    <USelect v-model="year" :items="years" size="lg" aria-label="Year" class="w-28" />
  </div>
</template>
