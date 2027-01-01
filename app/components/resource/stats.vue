<script lang="ts" setup>
const props = defineProps<{
  res: any;
}>();

const compact = (value: number) => Intl.NumberFormat('en-us', { notation: 'compact' }).format(value);

const views = computed(() => ({ icon: 'fas:eye', label: 'Views', value: props.res.views || 0 }));

const stats = computed(() => {
  // Runners-up of an award come without the others
  if (props.res.favCount === undefined && props.res.downloads === undefined) return [views.value];

  return [views.value, { icon: 'fas:download', label: 'Downloads', value: props.res.downloads || 0 }, { icon: 'fas:heart', label: 'Likes', value: props.res.favCount || 0 }];
});
</script>
<template>
  <dl class="flex gap-4 text-sm text-muted tabular-nums">
    <div v-for="stat in stats" :key="stat.label" class="flex items-center gap-1.5" :title="`${stat.value.toLocaleString('en-US')} ${stat.label.toLowerCase()}`">
      <dt>
        <UIcon :name="stat.icon" class="block size-3.5" />
        <span class="sr-only">{{ stat.label }}</span>
      </dt>
      <dd class="font-medium text-toned">{{ compact(stat.value) }}</dd>
    </div>
  </dl>
</template>
