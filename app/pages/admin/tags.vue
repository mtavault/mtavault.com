<script lang="ts" setup>
type AdminTag = { id: string; isSpecialTag: boolean; isTheme: boolean; count: number };
type Flag = 'isTheme' | 'isSpecialTag';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Tags', robots: 'noindex' });

const flags: { key: Flag; label: string; plural: string }[] = [
  { key: 'isTheme', label: 'Theme', plural: 'Themes' },
  { key: 'isSpecialTag', label: 'Special', plural: 'Special' },
];

const { $api } = useNuxtApp();
const toast = useToast();

const { data: tags, error, refresh } = await useAsyncData('admin-tags', () => $api<AdminTag[]>('/tag'), { deep: true });

const search = ref('');
const shownFlag = ref<Flag>();
const savingId = ref<string>();
const selected = ref<AdminTag>();
const isConfirmOpen = ref(false);
const isMergeOpen = ref(false);
const isDeleting = ref(false);

const filters = computed(() => [
  { key: undefined, label: 'All', count: tags.value?.length ?? 0 },
  ...flags.map(({ key, plural }) => ({ key, label: plural, count: tags.value?.filter((tag) => tag[key]).length ?? 0 })),
]);

const matches = computed(() => {
  const term = search.value.trim().toLowerCase();

  return (tags.value ?? []).filter((tag) => (!shownFlag.value || tag[shownFlag.value]) && tag.id.toLowerCase().includes(term));
});

const toggle = async (tag: AdminTag, flag: Flag, value: boolean) => {
  savingId.value = tag.id;
  tag[flag] = value;

  try {
    await $api(`/tag/${encodeURIComponent(tag.id)}`, { method: 'PATCH', body: { [flag]: value } });
  } catch (err: any) {
    tag[flag] = !value;
    toast.add({ title: `Could not change ${tag.id}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  savingId.value = undefined;
};

const getUploads = (tag: AdminTag) => `${tag.count.toLocaleString('en-US')} ${tag.count === 1 ? 'upload' : 'uploads'}`;

const confirm = (tag: AdminTag) => {
  selected.value = tag;
  isConfirmOpen.value = true;
};

const openMerge = (tag: AdminTag) => {
  selected.value = tag;
  isMergeOpen.value = true;
};

const remove = async () => {
  const tag = selected.value;
  if (!tag) return;

  isDeleting.value = true;

  try {
    await $api(`/tag/${encodeURIComponent(tag.id)}`, { method: 'DELETE' });
    toast.add({ title: `${tag.id} was deleted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not delete ${tag.id}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isDeleting.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <PageAdminPanel title="Tags">
    <div class="flex flex-col gap-1 text-sm text-muted">
      <p><strong class="font-semibold text-toned">Theme</strong> tags describe what a map looks like. The 8 with the most maps are shown on the Discover page.</p>
      <p><strong class="font-semibold text-toned">Special</strong> tags are highlighted and can only be added to uploads by the team.</p>
    </div>

    <AppLoadError v-if="error" title="Could not load the tags" @retry="refresh()" />

    <UPageCard v-else icon="fas:tags" title="All Tags">
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap gap-3">
          <UInput v-model="search" icon="fas:magnifying-glass" placeholder="Search tag..." aria-label="Search tags" class="min-w-48 flex-1" :ui="{ leadingIcon: 'size-4' }" />

          <div class="flex gap-1" role="group" aria-label="Show">
            <UButton
              v-for="filter in filters"
              :key="filter.label"
              :label="`${filter.label} (${filter.count})`"
              color="neutral"
              :variant="shownFlag === filter.key ? 'soft' : 'ghost'"
              :aria-pressed="shownFlag === filter.key"
              @click="shownFlag = filter.key"
            />
          </div>
        </div>

        <p v-if="!matches.length" class="text-sm text-muted">Nothing found.</p>

        <ul v-else class="flex flex-col divide-y divide-default">
          <li v-for="tag in matches" :key="tag.id" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5 text-sm">
            <div class="flex min-w-0 items-center gap-3">
              <ResourceTag :tag="tag.id" :is-special="tag.isSpecialTag" />
              <span class="text-xs whitespace-nowrap text-muted tabular-nums">{{ getUploads(tag) }}</span>
            </div>

            <div class="flex items-center gap-5">
              <USwitch
                v-for="{ key, label } in flags"
                :key="key"
                :model-value="tag[key]"
                :label="label"
                :aria-label="`${label}: ${tag.id}`"
                :disabled="savingId === tag.id"
                @update:model-value="toggle(tag, key, $event)"
              />
              <div class="flex gap-2">
                <UButton icon="fas:code-merge" color="neutral" size="sm" title="Merge into another tag" :aria-label="`Merge ${tag.id}`" @click="openMerge(tag)" />
                <UButton icon="fas:trash" color="error" size="sm" title="Delete" :aria-label="`Delete ${tag.id}`" @click="confirm(tag)" />
              </div>
            </div>
          </li>
        </ul>
      </div>
    </UPageCard>

    <PageAdminMergeTag v-model:open="isMergeOpen" :tag="selected" :tags="tags ?? []" @merged="refresh()" />

    <UModal v-model:open="isConfirmOpen" title="Delete this tag?" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
      <template #body>
        <p v-if="selected" class="text-sm text-toned">
          <template v-if="selected.count">
            <strong>{{ selected.id }}</strong> is removed from <strong>{{ getUploads(selected) }}</strong
            >. The uploads stay online, but this can't be undone.
          </template>
          <template v-else>
            <strong>{{ selected.id }}</strong> is not used by any upload.
          </template>
        </p>
      </template>
      <template #footer>
        <UButton label="Cancel" color="neutral" :disabled="isDeleting" @click="isConfirmOpen = false" />
        <UButton label="Delete tag" icon="fas:trash" color="error" variant="solid" :loading="isDeleting" @click="remove" />
      </template>
    </UModal>
  </PageAdminPanel>
</template>
