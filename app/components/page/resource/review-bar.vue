<script lang="ts" setup>
import { useAbility } from '@casl/vue';

const route = useRoute();
const ability = useAbility();

const { data, refresh } = await useResource(computed(() => route.params.id as string));

const isWaiting = computed(() => !data.value.isPublished && ability.can('manage', data.value.type));

const onReviewed = async (status: 'approved' | 'rejected') => {
  if (status === 'approved') return refresh();

  // Unsaved changes on the edit tab would keep the page open otherwise
  data.value.isDeleted = true;
  await navigateTo('/admin/uploads', { replace: true });
};
</script>
<template>
  <UPageCard v-if="isWaiting">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <p class="font-semibold text-highlighted">Waiting for approval</p>
      <PageResourceReviewButtons :resource="data" @reviewed="onReviewed" />
    </div>
  </UPageCard>
</template>
