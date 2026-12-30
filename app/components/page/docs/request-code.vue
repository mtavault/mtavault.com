<script lang="ts" setup>
import { codeLanguages, getRequestCode, type ApiSchema, type CodeLanguage } from '~/utils/api-docs';

const props = defineProps<{ url: string; answer: ApiSchema }>();

// The same for all examples on the page
const language = useState<CodeLanguage>('docs-language', () => 'lua');

const code = computed(() => getRequestCode(language.value, props.url, props.answer));
</script>
<template>
  <PageDocsCode :code="code">
    <template #title>
      <div class="-ml-1.5 flex gap-1" role="group" aria-label="Language">
        <button
          v-for="{ value, label } in codeLanguages"
          :key="value"
          type="button"
          :aria-pressed="language === value"
          class="rounded-md px-2 py-1 text-xs font-medium text-muted transition-colors hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-accented aria-pressed:text-highlighted"
          @click="language = value"
        >
          {{ label }}
        </button>
      </div>
    </template>
  </PageDocsCode>
</template>
