<script lang="ts" setup>
type Place = { path: string; line?: number; code?: string };
type Finding = { rule: string; label: string; hint: string; total: number; places: Place[] };

const props = defineProps<{
  resourceId: string;
  /** The latest one if it's missing */
  version?: string;
}>();

const { $api } = useNuxtApp();

const {
  data: check,
  status,
  error,
  refresh,
} = useLazyAsyncData(
  () => `check-${props.resourceId}-${props.version ?? 'latest'}`,
  () => $api<{ version: string; findings: Finding[] }>(`/admin/uploads/${props.resourceId}/check`, { query: { version: props.version } }),
  { server: false },
);

const isLoading = computed(() => !error.value && status.value !== 'success');

const getLocation = ({ path, line }: Place) => (line ? `${path}:${line}` : path);
const getLink = ({ path, line }: Place) => ({ path: `/studio/content/${props.resourceId}/files`, query: { version: check.value?.version, file: path, line } });
</script>
<template>
  <div class="flex flex-col gap-3 text-sm" aria-live="polite">
    <p v-if="isLoading" class="flex items-center gap-2 text-muted">
      <UIcon name="fas:spinner-third" class="size-4 shrink-0 animate-spin" />
      Checking the file…
    </p>

    <div v-else-if="error || !check" class="flex flex-wrap items-center gap-3">
      <p class="flex items-center gap-2 text-warning">
        <UIcon name="fas:triangle-exclamation" class="size-4 shrink-0" />
        {{ error?.data?.message ?? 'The file could not be checked.' }}
      </p>
      <UButton label="Try again" size="xs" color="neutral" @click="refresh()" />
    </div>

    <p v-else-if="!check.findings.length" class="flex items-center gap-2">
      <UIcon name="fas:check" class="size-4 shrink-0 text-success" />
      Nothing suspicious found in version {{ check.version }}
    </p>

    <template v-else>
      <p class="font-semibold text-highlighted">Please review the following in version {{ check.version }}</p>

      <ul class="flex flex-col gap-2">
        <li v-for="finding in check.findings" :key="finding.rule">
          <div v-if="!finding.places.length" class="flex items-center gap-3 rounded-lg bg-elevated px-3 py-2">
            <UIcon name="fas:triangle-exclamation" class="size-4 shrink-0 text-warning" />
            <span class="min-w-0 flex-1">
              <span class="font-medium text-highlighted">{{ finding.label }}</span>
              <span class="block text-xs wrap-anywhere text-muted">{{ finding.hint }}</span>
            </span>
          </div>

          <details v-else class="group rounded-lg bg-elevated">
            <summary class="flex cursor-pointer list-none items-center gap-3 rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
              <UIcon name="fas:triangle-exclamation" class="size-4 shrink-0 text-warning" />
              <span class="min-w-0 flex-1">
                <span class="font-medium text-highlighted">{{ finding.label }}</span>
                <span class="block text-xs text-muted">{{ finding.hint }}</span>
              </span>
              <span class="text-xs text-muted tabular-nums">{{ finding.total.toLocaleString('en-US') }}</span>
              <UIcon name="fas:chevron-down" class="size-3 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>

            <ul class="flex flex-col gap-2 px-3 pt-1 pb-3">
              <li v-for="(place, index) in finding.places" :key="index" class="min-w-0">
                <NuxtLink :to="getLink(place)" class="text-xs wrap-anywhere text-muted hover:text-highlighted hover:underline">{{ getLocation(place) }}</NuxtLink>
                <code v-if="place.code" class="mt-1 block rounded-md bg-black/40 px-2 py-1 font-mono text-xs wrap-anywhere whitespace-pre-wrap">{{ place.code }}</code>
              </li>
              <li v-if="finding.total > finding.places.length" class="text-xs text-muted">and {{ (finding.total - finding.places.length).toLocaleString('en-US') }} more</li>
            </ul>
          </details>
        </li>
      </ul>
    </template>

    <p v-if="check && !error" class="text-xs text-muted">The check only detects typical signs. It may miss issues, and many findings are harmless.</p>
  </div>
</template>
