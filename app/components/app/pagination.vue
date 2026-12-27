<script lang="ts" setup>
const props = defineProps<{
  total: number;
  /** Lets the visitor choose how many are on one page, the smallest one comes first */
  limits?: number[];
}>();

const page = defineModel<number>('page', { required: true });
const limit = defineModel<number>('limit', { required: true });

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / limit.value)));
const first = computed(() => Math.min((page.value - 1) * limit.value + 1, props.total));
const last = computed(() => Math.min(page.value * limit.value, props.total));

const limitItems = computed(() => props.limits?.map((value) => ({ label: `${value} per page`, value })));

// Stays with a bigger limit, there would be no way back to a smaller one
const isVisible = computed(() => props.total > (props.limits?.[0] ?? limit.value));

// The last page can disappear, for example while uploads are reviewed
const leaveMissingPage = () => {
  if (page.value > pageCount.value) page.value = pageCount.value;
};

// Not the page, it changes before the total of the new results is there
watch(() => props.total, leaveMissingPage);
onMounted(leaveMissingPage);
</script>
<template>
  <!-- Stays in reach while scrolling through the list -->
  <nav
    v-if="isVisible"
    aria-label="Pages"
    class="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-lg border border-accented bg-(--surface-solid)/85 p-1.5 shadow-xl shadow-black/50 backdrop-blur-md"
  >
    <!-- Small screens -->
    <div class="flex flex-1 items-center justify-between sm:hidden">
      <UButton icon="fas:chevron-left" color="neutral" variant="ghost" size="lg" aria-label="Previous page" :disabled="page <= 1" @click="page--" />
      <p class="text-sm text-muted tabular-nums">
        Page <span class="font-semibold text-highlighted">{{ page.toLocaleString('en-US') }}</span> of {{ pageCount.toLocaleString('en-US') }}
      </p>
      <UButton icon="fas:chevron-right" color="neutral" variant="ghost" size="lg" aria-label="Next page" :disabled="page >= pageCount" @click="page++" />
    </div>

    <UPagination
      v-model:page="page"
      class="max-sm:hidden"
      :items-per-page="limit"
      :total="total"
      show-edges
      :sibling-count="1"
      color="neutral"
      variant="ghost"
      active-color="primary"
      active-variant="solid"
      :ui="{ item: 'min-w-8 justify-center tabular-nums', ellipsis: 'text-muted' }"
    >
      <!-- The first and last page already have a number -->
      <template #first><span /></template>
      <template #last><span /></template>
    </UPagination>

    <div class="flex items-center gap-1 max-sm:hidden">
      <p class="px-2 text-sm text-muted tabular-nums max-md:hidden">{{ first.toLocaleString('en-US') }}–{{ last.toLocaleString('en-US') }} of {{ total.toLocaleString('en-US') }}</p>
      <template v-if="limitItems">
        <USeparator orientation="vertical" class="h-6 max-md:hidden" />
        <USelect
          v-model="limit"
          :items="limitItems"
          variant="ghost"
          aria-label="Results per page"
          :content="{ align: 'end' }"
          :ui="{ base: 'text-sm', trailingIcon: 'size-3.5' }"
          class="w-34 font-medium"
        />
      </template>
    </div>
  </nav>
</template>
