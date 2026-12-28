<script lang="ts" setup>
import type { UploadSummary, VariantType } from '~/utils/resource';

const MAX_RESULTS = 6;

const props = defineProps<{
  /** Finds everything without it */
  type?: VariantType;
}>();
defineSlots<{ default: (props: { upload: UploadSummary }) => any }>();

const { $api } = useNuxtApp();

const find = async (search: string) => {
  const { data } = await $api<{ data: UploadSummary[] }>('/resource', { query: { search, type: props.type, limit: MAX_RESULTS } });

  return data;
};
</script>
<template>
  <PageAdminSearchPicker v-slot="{ result }" :find="find" :get-key="(upload) => upload.id" placeholder="Search by name, author or tag..." label="Search uploads to add">
    <slot :upload="result" />
  </PageAdminSearchPicker>
</template>
