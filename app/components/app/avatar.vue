<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    /** Authors without an account have none */
    userId?: string | null;
    size?: '2xs' | 'xs' | 'sm' | 'lg' | 'xl';
    /** Size of the loaded image in pixels */
    width?: number;
  }>(),
  { width: 40 },
);

// The server doesn't know if the image exists
const status = ref<'unknown' | 'loading' | 'loaded' | 'missing'>('unknown');
const image = useTemplateRef('image');

// The load and error events are missed if the image is faster than the page, so it's checked directly
const checkImage = async () => {
  const element: HTMLImageElement | undefined = image.value?.imgEl;
  if (!element) return;

  if (element.complete && element.naturalWidth) {
    status.value = 'loaded';
    return;
  }

  const { userId } = props;
  status.value = 'loading';

  // Waits until it's loaded and fails if it's missing
  const isLoaded = await element.decode().then(
    () => true,
    () => false,
  );

  if (userId === props.userId) status.value = isLoaded ? 'loaded' : 'missing';
};

onMounted(checkImage);

watch(
  () => props.userId,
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
        v-if="userId && status !== 'missing'"
        ref="image"
        :src="`/.avatars/${userId}.webp`"
        provider="cdn"
        :width="width"
        :height="width"
        alt=""
        class="absolute inset-0 size-full object-cover data-error:hidden"
        :class="{ 'opacity-0': status === 'loading' }"
      />
    </span>
  </UAvatar>
</template>
