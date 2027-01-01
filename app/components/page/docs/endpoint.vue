<script lang="ts" setup>
import { getExample, getExampleValues, getFields, getRequestUrl, type ApiEndpoint, type ApiSchemas } from '~/utils/api-docs';

const props = defineProps<{ endpoint: ApiEndpoint; baseUrl: string; schemas: ApiSchemas }>();

defineEmits<{ try: [] }>();

const { id, path, summary, description, parameters, sameOptionsAs, answer, errors } = props.endpoint;

const pathParts = path.split(/({\w+})/);
const listed = sameOptionsAs ? parameters.filter((parameter) => parameter.in === 'path') : parameters;
const hasFields = getFields(answer, props.schemas).length > 0;

const url = getRequestUrl(props.baseUrl, props.endpoint, getExampleValues(props.endpoint));
const identifyCode = id === 'resource-identify' ? getIdentifyCode(props.baseUrl) : undefined;
const example = answer.format === 'binary' ? undefined : JSON.stringify(getExample(answer, props.schemas), null, 2);
</script>
<template>
  <article :id="id" class="grid scroll-mt-32 gap-x-10 gap-y-6 border-t border-default py-10 lg:scroll-mt-24 xl:grid-cols-2" :aria-labelledby="`${id}-title`">
    <div class="flex min-w-0 flex-col gap-6">
      <header class="flex flex-col gap-3">
        <h3 :id="`${id}-title`" class="text-lg! font-semibold text-highlighted">
          <a :href="`#${id}`" class="group rounded focus-visible:outline-2 focus-visible:outline-primary">
            {{ summary }}
            <span class="text-muted opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">#</span>
          </a>
        </h3>

        <div class="flex items-center gap-2.5 rounded-lg border border-default bg-elevated py-1.5 pr-1.5 pl-3">
          <span class="text-xs font-bold text-emerald-300">GET</span>
          <code class="min-w-0 flex-1 text-sm wrap-anywhere text-highlighted">
            <span v-for="(part, index) in pathParts" :key="index" :class="{ 'text-brand-300': index % 2 }">{{ part }}</span>
          </code>
          <UButton label="Try it" icon="fas:play" size="sm" :aria-label="`Try it: ${summary}`" :ui="{ leadingIcon: 'size-3' }" @click="$emit('try')" />
        </div>

        <PageDocsText v-if="description" :text="description" class="text-toned" />
      </header>

      <section v-if="parameters.length" class="flex flex-col" :aria-label="`Parameters of ${summary}`">
        <h4 class="text-sm! text-highlighted">Parameters</h4>
        <ul class="divide-y divide-default">
          <PageDocsField v-for="{ name, schema, description: text, required } in listed" :key="name" :name="name" :schema="schema" :description="text" :note="required ? 'required' : undefined" />
        </ul>
        <p v-if="sameOptionsAs" class="border-t border-default pt-3 text-sm text-toned">
          You can also use all parameters of
          <a :href="`#${sameOptionsAs.id}`" class="font-medium text-primary hover:underline">{{ sameOptionsAs.summary }}</a>.
        </p>
      </section>

      <section v-if="hasFields" class="flex flex-col gap-2" :aria-label="`Response of ${summary}`">
        <h4 class="text-sm! text-highlighted">Response</h4>
        <PageDocsFields :schema="answer" :schemas="schemas" />
      </section>

      <section v-if="errors.length" class="flex flex-col gap-2" :aria-label="`Errors of ${summary}`">
        <h4 class="text-sm! text-highlighted">Errors</h4>
        <ul class="flex flex-col gap-1.5 text-sm text-toned">
          <li v-for="{ status, description: reason } in errors" :key="status" class="flex gap-2.5">
            <code class="font-semibold text-red-300">{{ status }}</code>
            {{ reason }}
          </li>
        </ul>
      </section>
    </div>

    <!-- Stays in view next to long lists -->
    <div class="flex min-w-0 flex-col gap-4 xl:sticky xl:top-24 xl:self-start">
      <PageDocsRequestCode :url="url" :answer="answer" />
      <PageDocsCode v-if="example" title="Example response" :code="example" />
      <template v-if="identifyCode">
        <PageDocsCode title="Identify a map in MTA Lua" :code="identifyCode" />
        <PageDocsText
          text="Use this in a server-side script. Besides `function.fetchRemote`, it may need `general.ModifyOtherObjects` to read the files of other resources. You can check up to 30 maps per minute with this code."
          class="text-sm text-muted"
        />
      </template>
    </div>
  </article>
</template>
