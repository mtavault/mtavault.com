<script lang="ts" setup>
import { useContentProblems } from '~/composables/useContentProblems';
import { contentProblems } from '~/utils/admin';

const { data: problems, error, refresh } = await useContentProblems();
</script>
<template>
  <UPageCard icon="fas:triangle-exclamation" title="Content Problems">
    <AppLoadError v-if="error" title="Could not load the problems" @retry="refresh()" />

    <ul v-else class="-mx-2 grid gap-x-4 sm:grid-cols-2">
      <li v-for="{ problem, count } in problems" :key="problem">
        <PageAdminCountRow :to="`/admin/problems?problem=${problem}`" :icon="contentProblems[problem].icon" :label="contentProblems[problem].label" :count="count" />
      </li>
    </ul>
  </UPageCard>
</template>
