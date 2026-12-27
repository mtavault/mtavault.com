<script lang="ts" setup>
import { splitMentions } from '~/utils/comment';

const props = defineProps<{ text: string; mentions: string[] }>();

const parts = computed(() => splitMentions(props.text, props.mentions));
</script>
<template>
  <!-- Line breaks are shown, so there must be no other ones in here -->
  <!-- prettier-ignore -->
  <p class="text-sm wrap-anywhere whitespace-pre-line text-default"><template v-for="(part, index) in parts" :key="index"><ULink v-if="part.username" raw :to="{ name: 'users-username', params: { username: part.username } }" class="font-medium text-primary underline-offset-2 hover:underline focus-visible:underline">{{ part.text }}</ULink><template v-else>{{ part.text }}</template></template></p>
</template>
