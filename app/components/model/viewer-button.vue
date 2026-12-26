<script lang="ts" setup>
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    icon: string;
    label: string;
    /** Only for buttons that turn something on and off */
    isPressed?: boolean;
    portal?: boolean | HTMLElement;
  }>(),
  { isPressed: undefined, portal: true },
);
</script>
<template>
  <UTooltip :text="props.label" :portal="props.portal" :content="{ side: 'top' }" disable-hoverable-content>
    <UButton v-bind="$attrs" :icon="props.icon" color="neutral" :variant="props.isPressed ? 'soft' : 'ghost'" size="sm" :aria-label="props.label" :aria-pressed="props.isPressed" />
  </UTooltip>
</template>
