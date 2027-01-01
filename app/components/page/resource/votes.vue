<script lang="ts" setup>
import type { OpenVoting } from '~/utils/voting';

const props = defineProps<{ resourceId: string }>();

const { $api } = useNuxtApp();

const { data: votings } = await useAsyncData(`votings-of-${props.resourceId}`, () => $api<OpenVoting[]>(`/voting/resource/${props.resourceId}`));
</script>
<template>
  <div v-if="votings?.length" class="flex flex-col gap-3">
    <AwardVotingLink v-for="voting in votings" :key="voting.slug" :voting="voting" :title="`This map is nominated for ${voting.name}`" />
  </div>
</template>
