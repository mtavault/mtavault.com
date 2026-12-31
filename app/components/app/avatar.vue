<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    /** `avatarUrl` from the API, empty for users without one */
    src?: string | null;
    size?: '2xs' | 'xs' | 'sm' | 'lg' | 'xl';
    /** Size of the loaded image in pixels */
    width?: number;
  }>(),
  { width: 40 },
);

// The image can still be missing or fail to load
const status = ref<'unknown' | 'loading' | 'loaded' | 'missing'>('unknown');
const image = useTemplateRef('image');

// The load and error events are missed if the image is faster than the page, so it's checked directly.
// Otherwise it waits for them, decode() fails in Firefox as long as a lazy image has not started to load.
const checkImage = () => {
  const element: HTMLImageElement | undefined = image.value?.imgEl;
  if (!element) return;

  if (!element.complete) {
    status.value = 'loading';
    return;
  }

  status.value = element.naturalWidth ? 'loaded' : 'missing';
};

onMounted(checkImage);

watch(
  () => props.src,
  async () => {
    status.value = 'loading';
    await nextTick();
    checkImage();
  },
);
</script>
<template>
  <UAvatar :size="size" class="relative overflow-hidden text-muted">
    <span class="contents">
      <UIcon v-if="status !== 'loaded'" name="fas:user" class="size-[1em]" />
      <!-- NuxtImg sets data-error on missing images before the page is ready. The alt is empty because the name is always next to it. -->
      <NuxtImg
        v-if="src && status !== 'missing'"
        ref="image"
        :src="src"
        provider="cdn"
        :width="width"
        :height="width"
        loading="lazy"
        alt=""
        class="absolute inset-0 size-full object-cover data-error:hidden"
        :class="{ 'opacity-0': status === 'loading' }"
        @load="status = 'loaded'"
        @error="status = 'missing'"
      />
    </span>
  </UAvatar>
</template>
