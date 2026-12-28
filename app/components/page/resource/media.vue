<script lang="ts" setup>
const props = defineProps<{ resource: any; hasScene: boolean }>();
const emit = defineEmits<{ empty: [] }>();

type View = 'scene' | 'video';

const views: { value: View; label: string; icon: string }[] = [
  { value: 'scene', label: '3D', icon: 'fas:cube' },
  { value: 'video', label: 'Video', icon: 'fas:play' },
];

const view = ref<View>('scene');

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

    <AppSwitch v-if="hasSwitch" v-model="view" :items="views" label="Show" />
  </div>
</template>
