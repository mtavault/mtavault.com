<script lang="ts" setup>
type MergeTag = { id: string; count: number };

const props = defineProps<{
  tag?: MergeTag;
  /** The most used ones first */
  tags: MergeTag[];
}>();
const emit = defineEmits<{ merged: [] }>();
const isOpen = defineModel<boolean>('open', { required: true });

const { $api } = useNuxtApp();
const toast = useToast();

const target = ref<string>();
const isSaving = ref(false);

const items = computed(() => props.tags.filter((entry) => entry.id !== props.tag?.id).map(({ id, count }) => ({ label: id, value: id, count })));

// "Tropical," and "tropical" are most likely meant to be "Tropical"
const simplify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

watch(isOpen, () => {
  if (!isOpen.value) return;

  const name = simplify(props.tag?.id ?? '');
  target.value = name ? items.value.find((item) => simplify(item.value) === name)?.value : undefined;
});

const merge = async () => {
  const tag = props.tag;
  if (!tag || !target.value) return;

  isSaving.value = true;

  try {
    await $api(`/tag/${encodeURIComponent(tag.id)}/merge`, { method: 'POST', body: { into: target.value } });
    toast.add({ title: `${tag.id} is now part of ${target.value}`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not merge ${tag.id}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  emit('merged');
  isSaving.value = false;
  isOpen.value = false;
};
</script>
<template>
  <UModal v-model:open="isOpen" title="Merge this tag?" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
    <template #body>
      <div v-if="tag" class="flex flex-col gap-4">
        <UFormField :label="`Merge ${tag.id} into`">
          <USelectMenu v-model="target" :items="items" value-key="value" placeholder="Choose a tag..." :search-input="{ placeholder: 'Search tag...' }" size="lg" class="w-full">
            <template #item-trailing="{ item }">
              <span class="text-xs text-muted tabular-nums">{{ item.count.toLocaleString('en-US') }}</span>
            </template>
          </USelectMenu>
        </UFormField>

        <p class="text-sm text-toned">
          Everything tagged <strong>{{ tag.id }}</strong> gets <strong>{{ target ?? 'the other tag' }}</strong> instead, and <strong>{{ tag.id }}</strong> is deleted. This can't be undone.
        </p>
      </div>
    </template>
    <template #footer>
      <UButton label="Cancel" color="neutral" :disabled="isSaving" @click="isOpen = false" />
      <UButton label="Merge tags" icon="fas:code-merge" variant="solid" :disabled="!target" :loading="isSaving" @click="merge" />
    </template>
  </UModal>
</template>
