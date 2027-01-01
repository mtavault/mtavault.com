<script lang="ts" setup>
const props = defineProps<{
  label: string;
  /** One value per day, the last one is today */
  values: number[];
  since: string;
}>();

const DAY = 24 * 60 * 60 * 1000;

const formatDay = (index: number) => {
  if (index === props.values.length - 1) return 'Today';

  return new Date(new Date(props.since).getTime() + index * DAY).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
};

/** The next larger number of 2, 4, 10, 20, 40, 100..., so half of it is a round number too */
const top = computed(() => {
  const max = Math.max(...props.values, 2);
  const power = 10 ** Math.floor(Math.log10(max));

  return [1, 2, 4, 10].map((step) => step * power).find((step) => step >= max && step > 1)!;
});

const lines = computed(() => [top.value, top.value / 2, 0]);
const days = computed(() => props.values.map((value, index) => ({ value, day: formatDay(index), height: `${(value / top.value) * 100}%` })));
const axisDays = computed(() => [0, Math.floor((props.values.length - 1) / 2), props.values.length - 1].map(formatDay));

const compact = (value: number) => Intl.NumberFormat('en-US', { notation: value < 10_000 ? 'standard' : 'compact' }).format(value);
</script>
<template>
  <figure class="relative">
    <div class="flex gap-3 text-xs text-muted tabular-nums" aria-hidden="true">
      <div class="flex h-40 flex-col justify-between text-right">
        <span v-for="line in lines" :key="line" class="-my-2 leading-4">{{ compact(line) }}</span>
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div class="relative h-40">
          <div class="absolute inset-0 flex flex-col justify-between">
            <span v-for="line in lines" :key="line" class="h-px bg-(--ui-border)" />
          </div>

          <div class="relative flex h-full">
            <UTooltip v-for="{ value, day, height } in days" :key="day" :delay-duration="0" :content="{ side: 'top' }" disable-hoverable-content>
              <!-- The whole column reacts, short bars are hard to hit -->
              <div class="group flex h-full min-w-0 flex-1 items-end justify-center px-px">
                <div class="w-full max-w-6 rounded-t-sm bg-linear-to-t from-primary-700 to-primary-400 transition group-hover:brightness-130" :class="{ 'min-h-0.5': value }" :style="{ height }" />
              </div>
              <template #content>
                <span class="font-semibold text-highlighted tabular-nums">{{ value.toLocaleString('en-US') }}</span>
                <span class="text-muted">{{ day }}</span>
              </template>
            </UTooltip>
          </div>
        </div>

        <div class="flex justify-between">
          <span v-for="day in axisDays" :key="day">{{ day }}</span>
        </div>
      </div>
    </div>

    <!-- Firefox still shows the caption when the table itself is hidden -->
    <div class="sr-only">
      <table>
        <caption>
          {{
            label
          }}
          per day
        </caption>
        <tbody>
          <tr v-for="{ value, day } in days" :key="day">
            <th scope="row">{{ day }}</th>
            <td>{{ value.toLocaleString('en-US') }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </figure>
</template>
