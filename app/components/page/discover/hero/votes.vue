<script lang="ts" setup>
import { formatPeriod, isBrightColor } from '~/utils/award';
import { formatTimeLeft, type OpenVoting } from '~/utils/voting';

const { $api } = useNuxtApp();

const { data: votings } = await useAsyncData('open-votings', () => $api<OpenVoting[]>('/voting'));
</script>
<template>
  <div v-if="votings?.length" class="flex w-full max-w-lg flex-col gap-3">
    <!-- The whole card is the link, the button only looks like one -->
    <NuxtLink
      v-for="voting in votings"
      :key="voting.slug"
      :to="`/awards/${voting.slug}`"
      class="group flex items-center gap-3 rounded-lg bg-(--award-color)/15 p-3 ring ring-(--award-color)/40 transition ring-inset hover:bg-(--award-color)/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-4 sm:p-4"
      :style="{ '--award-color': voting.color || 'var(--ui-primary)' }"
    >
      <UIcon :name="voting.icon ?? 'fas:award'" class="size-7 shrink-0 text-(--award-color) sm:size-8" />

      <span class="min-w-0 flex-1">
        <span class="block leading-tight font-semibold text-highlighted sm:text-lg">Vote for {{ voting.name }}</span>
        <span class="mt-1 block text-xs text-toned sm:text-sm">
          {{ formatPeriod(voting.period) }} • <time :datetime="voting.closesAt">{{ formatTimeLeft(voting.closesAt) }}</time>
        </span>
      </span>

      <span
        class="inline-flex shrink-0 items-center gap-2 rounded-lg bg-(--award-color) px-3.5 py-2 text-sm font-semibold transition group-hover:brightness-110"
        :class="isBrightColor(voting.color) ? 'text-black' : 'text-white'"
      >
        Vote
        <UIcon name="fas:arrow-right" class="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </NuxtLink>
  </div>
</template>
