<script lang="ts" setup>
import { useResource } from '~/composables/useResource';

const route = useRoute();
const { data } = await useResource(computed(() => route.params.id as string));
</script>
<template>
  <UPageCard :ui="{ container: 'gap-y-3' }">
    <AppCardHeader icon="fas:circle-info" title="Details" />

    <dl class="-my-2.5 min-w-0 divide-y divide-default text-sm">
      <PageResourceDataMap v-if="data.type === 'map'" :resource="data" />
      <PageResourceDataResource v-else-if="data.type === 'resource'" :resource="data" />
      <PageResourceDataModel v-else :resource="data" />

      <PageResourceDataRow v-if="data.repository" icon="fab:github" label="Source code">
        <ULink raw :to="`https://github.com/${data.repository.fullName}`" target="_blank" rel="nofollow ugc noopener noreferrer" class="underline-offset-4 hover:underline">
          {{ data.repository.fullName }}
        </ULink>
      </PageResourceDataRow>

      <!-- Tags need the full width -->
      <div v-if="data.tags?.length" class="py-3">
        <dt class="sr-only">Tags</dt>
        <dd class="flex flex-wrap gap-1.5">
          <ResourceTag v-for="tag in data.tags" :key="tag.tagId" :tag="tag.tagId" :is-special="tag.isSpecial" />
        </dd>
      </div>
    </dl>
  </UPageCard>
</template>
