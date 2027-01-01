<script lang="ts" setup>
import type { OpenVoting } from '~/utils/voting';

const { $api } = useNuxtApp();

const { data: votings } = await useAsyncData('open-votings', () => $api<OpenVoting[]>('/voting'));
</script>
<template>
  <div v-if="votings?.length" class="flex w-full max-w-lg flex-col gap-3">
    <AwardVotingLink v-for="voting in votings" :key="voting.slug" :voting="voting" :title="`Vote for ${voting.name}`" />
  </div>
</template>
