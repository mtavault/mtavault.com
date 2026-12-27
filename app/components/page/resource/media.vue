<script lang="ts" setup>
const props = defineProps<{ resource: any; hasScene: boolean }>();
const emit = defineEmits<{ empty: [] }>();

const views = [
  { value: 'scene', label: '3D', icon: 'fas:cube' },
  { value: 'video', label: 'Video', icon: 'fas:play' },
] as const;

const view = ref<(typeof views)[number]['value']>('scene');

const hasSwitch = computed(() => props.hasScene && Boolean(props.resource.videoID));
const isVideoShown = computed(() => (hasSwitch.value ? view.value === 'video' : !props.hasScene));

const latestVersion = computed(() => props.resource.versions?.find((version: { isLatest: boolean }) => version.isLatest)?.number);
</script>
<template>
  <div v-if="hasScene || resource.videoID" class="flex flex-col gap-3">
    <!-- Only hidden, so the model keeps its position. The video is removed, it would keep playing otherwise. -->
    <div v-if="hasScene" v-show="!isVideoShown">
      <LazyModelViewer :key="latestVersion" :files-url="`/resource/${resource.id}/files`" @empty="emit('empty')" />
    </div>
    <PageResourceVideo v-if="isVideoShown" :video-id="resource.videoID" />

    <div v-if="hasSwitch" class="flex gap-1" role="group" aria-label="Show">
      <UButton
        v-for="entry in views"
        :key="entry.value"
        :label="entry.label"
        :icon="entry.icon"
        color="neutral"
        :variant="view === entry.value ? 'soft' : 'ghost'"
        :aria-pressed="view === entry.value"
        @click="view = entry.value"
      />
    </div>
  </div>
</template>
