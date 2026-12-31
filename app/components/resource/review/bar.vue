<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { useResource } from '~/composables/useResource';

const route = useRoute();
const ability = useAbility();

const { data, refresh } = await useResource(computed(() => route.params.id as string));

const isWaiting = computed(() => !data.value.isPublished && ability.can('manage', data.value.type));

const onReviewed = async (status: 'approved' | 'rejected') => {
  if (status === 'approved') return refresh();

  // Unsaved changes in the studio would keep the page open otherwise
  data.value.isDeleted = true;
  await navigateTo('/admin/uploads', { replace: true });
};
</script>
<template>
  <UPageCard v-if="isWaiting">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <p class="font-semibold text-highlighted">Waiting for approval</p>
      <ResourceReviewButtons :resource="data" @reviewed="onReviewed" />
    </div>
    <ResourceReviewCheck :resource-id="data.id" />
  </UPageCard>
</template>
