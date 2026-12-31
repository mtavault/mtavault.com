<script lang="ts" setup>
import { useGitHubAccount } from '~/composables/useGitHubAccount';

definePageMeta({ layout: 'studio' });
useSeoMeta({ title: 'Connections', robots: 'noindex' });

const { data: github, error, refresh } = await useGitHubAccount();
</script>
<template>
  <AppDashboardPanel title="Connections">
    <AppLoadError v-if="error" title="Could not load your connections" @retry="refresh()" />
    <PageStudioConnectionsGithub v-else-if="github" :connection="github" @changed="refresh()" />
  </AppDashboardPanel>
</template>
