<script lang="ts" setup>
import { scriptTypeLabels } from '~/utils/resource';

type ResourceMeta = {
  clientScripts: number;
  serverScripts: number;
  sharedScripts: number;
  files: number;
  exports: number;
  includes: string[];
  rights: string[];
  minVersion?: string | null;
};

const props = defineProps<{ resource: any }>();

const meta = computed<ResourceMeta | undefined>(() => props.resource.meta);

const scripts = computed(() => {
  if (!meta.value) return '';

  const { clientScripts, serverScripts, sharedScripts } = meta.value;
  const counts: [number, string][] = [
    [clientScripts, 'client'],
    [serverScripts, 'server'],
    [sharedScripts, 'shared'],
  ];

  return counts
    .filter(([count]) => count)
    .map(([count, side]) => `${count}\u00a0${side}`)
    .join(', ');
});

// They are all named like function.kickPlayer
const rights = computed(() => meta.value?.rights.map((right) => right.replace(/^function\./, '')) ?? []);
</script>
<template>
  <PageResourceDataRow icon="fas:code" label="Type">
    {{ scriptTypeLabels[resource.resourceType as keyof typeof scriptTypeLabels] }}
  </PageResourceDataRow>

  <!-- Missing on resources that were uploaded before it was saved -->
  <template v-if="meta">
    <PageResourceDataRow v-if="scripts" icon="fas:file-code" label="Scripts">
      <span class="tabular-nums">{{ scripts }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow icon="fas:folder" label="Files">
      <span class="tabular-nums">{{ meta.files.toLocaleString('en-US') }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow v-if="meta.exports" icon="fas:plug" label="Exported functions">
      <span class="tabular-nums">{{ meta.exports.toLocaleString('en-US') }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow v-if="meta.minVersion" icon="fas:code-branch" label="Minimum MTA Version">
      <span class="tabular-nums">{{ meta.minVersion }}</span>
    </PageResourceDataRow>

    <PageResourceDataRow v-if="meta.includes.length" icon="fas:link" label="Requires">
      <PageResourceDataList :items="meta.includes" name="resources" />
    </PageResourceDataRow>

    <PageResourceDataRow v-if="rights.length" icon="fas:shield-halved" label="Rights">
      <PageResourceDataList :items="rights" name="rights" />
    </PageResourceDataRow>
  </template>
</template>
