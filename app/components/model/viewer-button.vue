<script lang="ts" setup>
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** Not needed if there is something else in the button */
    icon?: string;
    label: string;
    /** Only for buttons that turn something on and off */
    isPressed?: boolean;
    portal?: boolean | HTMLElement;
  }>(),
  { icon: undefined, isPressed: undefined, portal: true },
);
</script>
<template>
  <UTooltip :text="props.label" :portal="props.portal" :content="{ side: 'top' }" disable-hoverable-content>
    <UButton
      v-bind="$attrs"
      :icon="props.icon"
      :color="props.isPressed ? 'primary' : 'neutral'"
      :variant="props.isPressed ? 'soft' : 'ghost'"
      square
      :aria-label="props.label"
      :aria-pressed="props.isPressed"
    >
      <slot />
    </UButton>
  </UTooltip>
</template>
