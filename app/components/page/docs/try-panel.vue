<script lang="ts" setup>
import { formatFileSize } from '~/utils/format';
import { getExampleValues, getRequestUrl, type ApiEndpoint, type ApiValues } from '~/utils/api-docs';

type Result = { status: number; duration: number; size: number; text?: string };

const props = defineProps<{ endpoint: ApiEndpoint; baseUrl: string }>();
const isOpen = defineModel<boolean>('open', { required: true });

const config = useRuntimeConfig();

const values = ref<ApiValues>({});
const result = shallowRef<Result>();
const hasFailed = ref(false);
const isLoading = ref(false);
const resultElement = useTemplateRef<HTMLElement>('result');
let controller: AbortController | undefined;

const reset = () => {
  controller?.abort();
  values.value = getExampleValues(props.endpoint);
  result.value = undefined;
  hasFailed.value = false;
  isLoading.value = false;
};

watch(() => props.endpoint, reset, { immediate: true });
onBeforeUnmount(() => controller?.abort());

const url = computed(() => getRequestUrl(props.baseUrl, props.endpoint, values.value));
const canSend = computed(() => props.endpoint.parameters.every(({ name, required }) => !required || String(values.value[name] ?? '').trim()));

const getEnumItems = (items: string[]) => items.map((value) => ({ label: value, value }));

const formatAnswer = (text: string) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
};

/** Without the account of the visitor, so the answer is the same that a script gets */
const request = async (signal: AbortSignal): Promise<Result> => {
  const start = performance.now();
  const response = await fetch(getRequestUrl(config.public.api, props.endpoint, values.value), { credentials: 'omit', signal });
  const content = await response.blob();
  const isFile = response.ok && props.endpoint.answer.format === 'binary';

  return {
    status: response.status,
    duration: Math.round(performance.now() - start),
    size: content.size,
    text: isFile ? undefined : formatAnswer(await content.text()),
  };
};

const send = async () => {
  if (!canSend.value) return;

  controller?.abort();
  const current = (controller = new AbortController());
  isLoading.value = true;
  hasFailed.value = false;

  try {
    const answer = await request(current.signal);
    if (current.signal.aborted) return;

    result.value = answer;
  } catch {
    if (current.signal.aborted) return;

    result.value = undefined;
    hasFailed.value = true;
  }

  isLoading.value = false;
  await nextTick();
  resultElement.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
</script>
<template>
  <USlideover v-model:open="isOpen" :title="endpoint.summary" description="Send a request to the API and view the response." :ui="{ content: 'sm:max-w-2xl', footer: 'flex-col items-stretch gap-3' }">
    <template #body>
      <form id="docs-try" class="flex flex-col gap-6" @submit.prevent="send">
        <div v-if="endpoint.parameters.length" class="grid gap-4 sm:grid-cols-2">
          <UFormField v-for="{ name, schema, required } in endpoint.parameters" :key="name" :label="name" :required="required">
            <USwitch v-if="schema.type === 'boolean'" v-model="values[name] as boolean" class="py-2" />
            <USelectMenu
              v-else-if="schema.enum || schema.items?.enum"
              v-model="values[name] as string"
              :items="getEnumItems((schema.enum ?? schema.items?.enum)!)"
              value-key="value"
              :multiple="Boolean(schema.items)"
              :search-input="false"
              clear
              placeholder="Not set"
              class="w-full"
            />
            <UInputTags v-else-if="schema.items" v-model="values[name] as string[]" add-on-blur placeholder="Type and press Enter" class="w-full" />
            <UInput v-else v-model="values[name] as string" :inputmode="schema.type === 'number' ? 'numeric' : undefined" class="w-full" />
          </UFormField>
        </div>
        <p v-else class="text-sm text-toned">This request does not require any parameters.</p>
      </form>

      <div ref="result" class="scroll-mt-4 pt-6" role="status">
        <UAlert v-if="hasFailed" icon="fas:triangle-exclamation" color="error" variant="soft" title="Could not reach the API" description="Please check your connection and try again." />
        <div v-else-if="result" class="flex flex-col gap-3">
          <p class="flex flex-wrap items-center gap-2 text-sm text-muted tabular-nums">
            <UBadge :label="String(result.status)" :color="result.status < 400 ? 'success' : 'error'" variant="soft" />
            <span>{{ result.duration }} ms</span>
            <span aria-hidden="true">•</span>
            <span>{{ formatFileSize(result.size) }}</span>
          </p>
          <p v-if="result.text === undefined" class="text-sm text-toned">The request was successful. The response is the file itself and cannot be displayed here.</p>
          <p v-else-if="!result.text" class="text-sm text-toned">The response is empty.</p>
          <PageDocsCode v-else title="Response" :code="result.text" />
        </div>
      </div>
    </template>

    <template #footer>
      <code class="max-h-20 overflow-y-auto rounded-lg bg-elevated px-3 py-2 text-xs wrap-anywhere text-toned">{{ url }}</code>
      <UButton type="submit" form="docs-try" label="Send request" icon="fas:paper-plane" variant="solid" size="lg" block :loading="isLoading" :disabled="!canSend" />
    </template>
  </USlideover>
</template>
