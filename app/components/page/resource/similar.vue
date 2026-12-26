<script lang="ts" setup>
import { resourceTypes, type VariantType } from '~/utils/resource';

const props = defineProps<{ resource: any }>();

const { $api } = useNuxtApp();

// Loads in the browser, so the page doesn't have to wait for it
const { data: similar, error } = useLazyAsyncData(`similar-${props.resource.id}`, () => $api<any[]>(`/resource/${props.resource.id}/similar`), { server: false });

const isLoading = computed(() => !similar.value && !error.value);

const title = `You might like these too:`;
</script>
<template>
  <section v-if="isLoading || similar?.length" class="flex flex-col gap-3 pt-2" :aria-label="title" :aria-busy="isLoading">
    <div class="font-semibold text-highlighted">{{ title }}</div>

    <!-- Same size as the entries, so nothing moves when they appear -->
    <div v-if="isLoading" class="flex flex-col gap-4" aria-hidden="true">
      <div v-for="i in 8" :key="i" class="flex gap-2.5">
        <USkeleton class="aspect-video w-[45%] max-w-42 shrink-0 self-start rounded-lg" />

        <div class="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <USkeleton class="h-3.5 w-full" />
          <USkeleton class="h-3 w-2/3" />
          <USkeleton class="h-3 w-1/2" />
        </div>
      </div>
    </div>

    <ul v-else class="flex flex-col gap-4">
      <li v-for="item in similar" :key="item.id">
        <ResourceCardSuggestion :res="item" />
      </li>
    </ul>
  </section>
</template>
