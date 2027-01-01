<script lang="ts" setup>
const props = defineProps<{ baseUrl: string; fileUrl: string }>();

const { copy, copied } = useClipboard({ legacy: true });

const notes = [
  { icon: 'fas:unlock', title: 'No API key required', text: 'The API is free of charge and does not require an account. It only returns public uploads.' },
  {
    icon: 'fas:gauge',
    title: '300 requests per minute',
    text: 'This limit applies per IP address, and some endpoints have a lower one. If it is exceeded, the API responds with `429`, and the `Retry-After` header specifies how many seconds to wait. We recommend caching responses.',
  },
  { icon: 'fas:box-archive', title: 'No bulk downloads', text: 'Please contact an administrator before downloading a large number of uploads. Otherwise, your access may be restricted.' },
  { icon: 'fas:server', title: 'Server-side only', text: 'Send requests from your MTA server, bot or backend. Browsers block requests from other websites.' },
  { icon: 'fas:link', title: 'Id or name', text: 'An upload can be requested by its id or its `sfu`, the short name shown in its URL.' },
  { icon: 'fas:list', title: 'Lists in Lua', text: 'Some responses are a plain list, and `fromJSON` returns each entry separately. Wrap it like `{ fromJSON(body) }` to get a table.' },
  { icon: 'fas:shuffle', title: 'Undocumented fields', text: 'Responses may contain fields that are not listed here. Do not rely on them, as they can change at any time.' },
];

const quickStart = `fetchRemote("${props.baseUrl}/resource?type=map&limit=5", {}, function(body, info)
    if not info.success then return end

    for _, map in ipairs(fromJSON(body).data) do
        outputChatBox(map.name .. " (" .. map.views .. " views)")
    end
end)`;
</script>
<template>
  <div class="flex flex-col gap-12 pb-12">
    <header id="introduction" class="grid scroll-mt-32 items-center gap-x-10 gap-y-8 xl:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-5">
        <div class="flex items-center gap-2 text-sm font-medium text-toned">
          <UIcon name="fas:code" class="size-4 text-primary" />
          For developers
        </div>
        <h1 class="text-3xl! font-bold text-highlighted sm:text-4xl!">mtavault API</h1>
        <p class="max-w-xl text-lg text-toned">Integrate thousands of maps, models and resources into your own MTA server, bot or tool with a few lines of code.</p>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex min-w-0 items-center gap-2 rounded-lg border border-default bg-elevated py-1 pr-1 pl-3">
            <code class="min-w-0 truncate text-sm text-highlighted">{{ baseUrl }}</code>
            <UButton
              :icon="copied ? 'fas:check' : 'fas:copy'"
              :aria-label="copied ? 'Copied' : 'Copy the URL'"
              color="neutral"
              variant="ghost"
              size="sm"
              :ui="{ leadingIcon: 'size-3.5' }"
              @click="copy(baseUrl)"
            />
          </div>
          <UButton :to="fileUrl" external target="_blank" label="OpenAPI file" icon="fas:file-code" color="neutral" />
        </div>
      </div>

      <div class="flex min-w-0 flex-col gap-3">
        <PageDocsCode title="Show the five newest maps in chat" :code="quickStart" />
        <PageDocsText
          text="MTA blocks `fetchRemote` by default. Add `function.fetchRemote` to the `aclrequest` in your meta.xml, then allow it with `aclrequest allow <resource> all` in the server console."
          class="text-sm text-muted"
        />
      </div>
    </header>

    <section id="good-to-know" class="flex scroll-mt-32 flex-col gap-5 lg:scroll-mt-24" aria-label="Usage notes">
      <PageDiscoverSectionHeader icon="fas:lightbulb" title="Usage notes" />
      <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <li v-for="{ icon, title, text } in notes" :key="title" class="flex flex-col gap-1.5 rounded-lg border border-default bg-elevated p-4">
          <h3 class="flex items-center gap-2 text-base! font-semibold text-highlighted">
            <UIcon :name="icon" class="size-4 shrink-0 text-primary" />
            {{ title }}
          </h3>
          <PageDocsText :text="text" class="text-sm text-toned" />
        </li>
      </ul>
    </section>

    <PageDocsImages />
  </div>
</template>
